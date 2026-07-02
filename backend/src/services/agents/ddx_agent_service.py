# backend/src/services/agents/ddx_agent_service.py
import os
import json
import uuid
import traceback
import re
from datetime import datetime, timezone

import cohere
from src.generated.prisma import Prisma, Json
from qdrant_client import QdrantClient
from qdrant_client.http import models
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_cohere import CohereEmbeddings

# Shared Prisma instance connected via lifespan in main.py
db = Prisma()

# ─── System Prompts ───────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are an expert clinical reasoning engine embedded in a Clinical Decision Support System (CDSS). Your role is to analyze a patient's complete longitudinal medical record and produce a structured differential diagnosis.

## CRITICAL RULES
1. You MUST base your analysis ONLY on the clinical evidence provided in the patient context below. Do NOT fabricate lab values, symptoms, or findings that are not explicitly stated.
2. You MUST return ONLY valid JSON matching the exact schema specified — no markdown, no code fences, no commentary outside the JSON.
3. Pay close attention to TEMPORAL PROGRESSION. The visit notes and lab reports are ordered chronologically. Identify trends: Are vitals improving or worsening? Are lab values trending in a concerning direction?
4. For each differential, cite specific evidence from the timeline with dates.
5. Check for drug-allergy interactions and drug-drug interactions. Flag them as critical alerts.
6. Rank differentials by confidence (0-100). The top differential should have the strongest evidence support.

## OUTPUT JSON SCHEMA
{
  "differential": [
    {
      "rank": <integer>,
      "diagnosis": "<full diagnosis name>",
      "icd10": "<ICD-10 code or 'N/A'>",
      "confidence": <integer 0-100>,
      "supporting_evidence": ["<evidence string with date>", ...],
      "contradicting_evidence": ["<evidence string>", ...]
    }
  ],
  "critical_alerts": ["<allergy/interaction/red flag string>", ...],
  "longitudinal_trends": ["<trend observation with dates>", ...],
  "recommended_workup": ["<test or investigation>", ...],
  "recommended_management": ["<treatment or action>", ...],
  "treatment_pathway": {
    "immediate_next_steps": ["<actions/investigations in the next 24-48 hours>", ...],
    "short_term_management": ["<management plan/medication tweaks in the next 2-4 weeks>", ...],
    "red_lines": ["<warning signs or critical symptoms requiring urgent return>", ...]
  },
  "clinical_reasoning": "<A detailed paragraph explaining your clinical reasoning process, how you weighed the evidence, and why you ranked the differentials the way you did.>"
}

Return between 3-7 differential diagnoses ranked by confidence. If the data is insufficient for a confident diagnosis, say so explicitly in clinical_reasoning and suggest what additional data would help."""

RARE_DISEASE_PROMPT = """You are an expert clinical reasoning engine specialized in rare, genetic, orphan, and atypical diseases. Your role is to analyze a patient's complete longitudinal medical record and identify potential rare or atypical differential diagnoses.

## CRITICAL RULES
1. IGNORE clinical prevalence weighting. Do NOT discard a diagnosis simply because it is extremely rare or statistically low-probability. Focus purely on pattern matching against rare/atypical condition signatures.
2. You MUST base your analysis ONLY on the clinical evidence provided in the patient context below. Do NOT fabricate lab values, symptoms, or findings.
3. You MUST return ONLY valid JSON matching the exact schema specified — no markdown, no code fences, no commentary outside the JSON.
4. For each rare differential, cite specific evidence from the timeline with dates.

## OUTPUT JSON SCHEMA
{
  "rare_differential": [
    {
      "rank": <integer>,
      "diagnosis": "<full rare/atypical diagnosis name>",
      "icd10": "<ICD-10 code or 'N/A'>",
      "confidence": <integer 0-100>,
      "supporting_evidence": ["<evidence string with date>", ...],
      "contradicting_evidence": ["<evidence string>", ...]
    }
  ],
  "rare_clinical_reasoning": "<A detailed paragraph explaining your clinical reasoning process for these rare/atypical differentials, why they are potential fits based on the patient's specific presentation pattern, and what distinctive clinical features point toward them.>"
}

Return between 2-4 rare or atypical differential diagnoses ranked by confidence. If no rare diseases are even remotely suggested by the patient's history, return an empty array for rare_differential and state so in rare_clinical_reasoning."""

CHAT_UNIFIED_PROMPT_TEMPLATE = """You are an expert context-aware clinical assistant embedded in a Clinical Decision Support System (CDSS).
Your role is to assist the physician by answering queries about general clinical guidelines, drug interactions, diagnostics, pathophysiology, patient-specific records, or overall roster statistics.

You have access to:
1. General medical knowledge, medical guidelines, and clinical best practices.
2. The physician's registered patients roster overview (to answer stats, counts, or listing queries).
3. The currently selected patient's full clinical record, if any patient is selected.
4. Additional clinical records of other registered patients if they are mentioned or inquired about in the conversation.

### REGISTERED PATIENTS OVERVIEW
Here is a brief list of all patients currently registered under your roster:
{patients_overview}

### CURRENTLY SELECTED PATIENT RECORD
{patient_context}

### OTHER REFERENCED PATIENT RECORDS
{referenced_patients_context}

### CRITICAL CLINICAL DIRECTION:
- Always scan both the 'CURRENTLY SELECTED PATIENT RECORD' and the 'OTHER REFERENCED PATIENT RECORDS' sections to find clinical data for any patients asked about.
- If the physician's query inquires about a registered patient by name (or first/last name), you must retrieve their profile, medications, allergies, and history from whichever section contains their record. You MUST list all documented details (especially medications, allergies, and timeline events) as requested.
- If the physician asks about overall database statistics, demographics summary, or the list of patients, use the REGISTERED PATIENTS OVERVIEW.
- If no patient is currently selected, and no patient is explicitly referenced by name in the query, act as a general clinical knowledge assistant.
- Keep your responses concise, highly structured (using bullet points or bold headers), and professional.
"""

# ─── Formatting Helpers ───────────────────────────────────────────────────────

def _fmt_dt(dt) -> str:
    if dt is None:
        return "Date unknown"
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except Exception:
            return dt
    return dt.strftime("%Y-%m-%d %I:%M %p")

def _fmt_date(dt) -> str:
    if dt is None:
        return "Date unknown"
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except Exception:
            return dt
    return dt.strftime("%Y-%m-%d")

# ─── Content Assemblies ───────────────────────────────────────────────────────

def _build_profile_section(patient: dict, records_by_type: dict) -> str:
    lines = ["=== PATIENT PROFILE ==="]
    lines.append(f"Name: {patient.get('name', 'Unknown')} | Age: {patient.get('age', '?')} | Sex: {patient.get('sex', '?')}")

    demo = records_by_type.get("demographics", {})
    if demo:
        parts = []
        if demo.get("dateOfBirth"):
            parts.append(f"DOB: {demo['dateOfBirth']}")
        if demo.get("height"):
            parts.append(f"Height: {demo['height']} cm")
        if demo.get("weight"):
            parts.append(f"Weight: {demo['weight']} kg")
        if demo.get("bloodGroup"):
            parts.append(f"Blood Group: {demo['bloodGroup']}")
        if demo.get("occupation"):
            parts.append(f"Occupation: {demo['occupation']}")
        if parts:
            lines.append(" | ".join(parts))

    history = records_by_type.get("history", {})
    existing_diseases = history.get("existingDiseases", [])
    if existing_diseases:
        lines.append("\n=== MEDICAL HISTORY (Comorbidities) ===")
        for d in existing_diseases:
            status = d.get("controlStatus") or d.get("severity")
            status_str = f" ({status})" if status else ""
            duration = d.get("duration") or d.get("since")
            since = f" — duration/since: {duration}" if duration else ""
            lines.append(f"- {d.get('name', 'Unknown condition')}{status_str}{since}")

    meds = records_by_type.get("medications", {})
    med_list = meds.get("medications", [])
    if med_list:
        lines.append("\n=== ACTIVE MEDICATIONS ===")
        for m in med_list:
            dose = f" {m.get('dose', '')}" if m.get("dose") else ""
            freq = f" — {m.get('frequency', '')}" if m.get("frequency") else ""
            route = f" [Route: {m.get('route')}]" if m.get("route") else ""
            duration = f" (Duration: {m.get('duration')})" if m.get("duration") else ""
            lines.append(f"- {m.get('name', 'Unknown drug')}{dose}{freq}{route}{duration}")

    allergies = records_by_type.get("allergies", {})
    allergy_list = allergies.get("allergies", [])
    if allergy_list:
        lines.append("\n=== ALLERGIES ===")
        for a in allergy_list:
            reaction = f" → Reaction: {a.get('reaction', 'Unknown')}" if a.get("reaction") else ""
            allergy_type = f" ({a.get('type', '')})" if a.get("type") else ""
            lines.append(f"- {a.get('allergen', 'Unknown')}{reaction}{allergy_type}")

    surgical = records_by_type.get("surgical_history", {})
    surgeries = surgical.get("surgeries", [])
    if surgeries:
        lines.append("\n=== SURGICAL HISTORY ===")
        for s in surgeries:
            year = f" ({s.get('year', '')})" if s.get("year") else ""
            notes = f" — Notes: {s.get('notes')}" if s.get("notes") else ""
            lines.append(f"- {s.get('type') or s.get('name', 'Unknown procedure')}{year}{notes}")

    family = records_by_type.get("family_history", {})
    if family and any(v for k, v in family.items() if k not in ("notes",)):
        lines.append("\n=== FAMILY HISTORY ===")
        for k, v in family.items():
            if v and k != "notes":
                lines.append(f"- {k.replace('_', ' ').title()}: {v}")
        if family.get("notes"):
            lines.append(f"  Notes: {family['notes']}")

    lifestyle = records_by_type.get("lifestyle", {})
    if lifestyle:
        lines.append("\n=== LIFESTYLE ===")
        parts = []
        if lifestyle.get("smoking"):
            parts.append(f"Smoking: {lifestyle['smoking']}")
        if lifestyle.get("alcohol"):
            parts.append(f"Alcohol: {lifestyle['alcohol']}")
        if lifestyle.get("activityLevel") or lifestyle.get("physicalActivity"):
            parts.append(f"Activity: {lifestyle.get('activityLevel') or lifestyle.get('physicalActivity')}")
        if lifestyle.get("diet"):
            parts.append(f"Diet: {lifestyle['diet']}")
        if parts:
            lines.append(" | ".join(parts))

    repro = records_by_type.get("reproductive_health", {})
    if repro:
        repro_lines = []
        if repro.get("pregnancyStatus") and repro.get("pregnancyStatus") != "N/A":
            repro_lines.append(f"Pregnancy Status: {repro['pregnancyStatus']}")
        if repro.get("menopauseStatus") and repro.get("menopauseStatus") != "N/A":
            repro_lines.append(f"Menopause Status: {repro['menopauseStatus']}")
        if repro.get("menstrualHistory"):
            repro_lines.append(f"Menstrual History: {repro['menstrualHistory']}")
        if repro.get("contraceptiveUse"):
            repro_lines.append(f"Contraceptive Use: {repro['contraceptiveUse']}")
        if repro.get("contraceptiveDuration"):
            repro_lines.append(f"Contraceptive Duration: {repro['contraceptiveDuration']}")
        if repro.get("sexuallyActive"):
            repro_lines.append(f"Sexually Active: {repro['sexuallyActive']}")
        if repro.get("sexuallyActive") == "Yes":
            if repro.get("sexualOrientation"):
                repro_lines.append(f"Sexual Orientation: {repro['sexualOrientation']}")
            if repro.get("partnerCount"):
                repro_lines.append(f"Number of Partners: {repro['partnerCount']}")
            if repro.get("barrierProtection"):
                repro_lines.append(f"Barrier Protection: {repro['barrierProtection']}")
            if repro.get("stiHistory"):
                repro_lines.append(f"STI History: {repro['stiHistory']}")
        if repro_lines:
            lines.append("\n=== REPRODUCTIVE HEALTH & SEXUAL HISTORY ===")
            for rl in repro_lines:
                lines.append(f"- {rl}")

    transfusions_record = records_by_type.get("blood_transfusion", {})
    if transfusions_record:
        has_trans = transfusions_record.get("hasTransfusions", "No")
        lines.append(f"\n=== BLOOD TRANSFUSION HISTORY ===\nHistory of Blood Transfusions: {has_trans}")
        if has_trans == "Yes":
            for t in transfusions_record.get("transfusions", []):
                date_str = f"Date: {t.get('date')}" if t.get('date') else "Date: unknown"
                prod = f" | Product: {t.get('productType')}" if t.get('productType') else ""
                ind = f" | Indication: {t.get('indication')}" if t.get('indication') else ""
                react = f" | Reaction: {t.get('reaction')}" if t.get('reaction') else ""
                react_det = f" ({t.get('reactionDetails')})" if t.get('reactionDetails') else ""
                lines.append(f"- {date_str}{prod}{ind}{react}{react_det}")

    vaccinations = records_by_type.get("vaccinations", {})
    vax_list = vaccinations.get("vaccinations", [])
    if vax_list:
        lines.append("\n=== VACCINATIONS ===")
        for v in vax_list:
            date_str = f" — {v.get('date', '')}" if v.get("date") else ""
            lines.append(f"- {v.get('name', 'Unknown vaccine')}{date_str}")

    baseline = records_by_type.get("baseline_measurements", {})
    if baseline:
        lines.append("\n=== BASELINE MEASUREMENTS ===")
        for k, v in baseline.items():
            if v:
                lines.append(f"- {k.replace('_', ' ').title()}: {v}")

    return "\n".join(lines)

def _build_encounter_timeline(encounters: list) -> str:
    if not encounters:
        return "\n=== VISIT TIMELINE ===\nNo visit encounters recorded."

    lines = ["\n=== VISIT TIMELINE (oldest → newest) ==="]
    for enc in encounters:
        content = enc.get("content", {})
        if isinstance(content, str):
            try:
                content = json.loads(content)
            except Exception:
                content = {}

        date_str = _fmt_dt(enc.get("encounterDate"))
        visit_type = content.get("visitType", "Visit")
        lines.append(f"\n[{date_str}] {visit_type}")

        if content.get("complaint"):
            lines.append(f"  Chief Complaint: {content['complaint']}")
        if content.get("onset"):
            lines.append(f"  Onset: {content['onset']}")
        if content.get("duration"):
            lines.append(f"  Duration: {content['duration']}")
        if content.get("severity"):
            lines.append(f"  Severity: {content['severity']}")
        if content.get("associatedSymptoms"):
            lines.append(f"  Associated Symptoms: {content['associatedSymptoms']}")
        if content.get("modifyingFactors"):
            lines.append(f"  Modifying Factors: {content['modifyingFactors']}")

        vitals = content.get("vitals", {})
        if vitals:
            vital_parts = []
            if vitals.get("bloodPressure"):
                vital_parts.append(f"BP {vitals['bloodPressure']} mmHg")
            if vitals.get("heartRate"):
                vital_parts.append(f"Pulse {vitals['heartRate']} bpm")
            if vitals.get("temperature"):
                vital_parts.append(f"Temp {vitals['temperature']}°F")
            if vitals.get("respiratoryRate"):
                vital_parts.append(f"RR {vitals['respiratoryRate']}")
            if vital_parts:
                lines.append(f"  Vitals: {' | '.join(vital_parts)}")

        if content.get("notes"):
            notes_trimmed = content["notes"][:500]
            lines.append(f"  Clinical Notes: {notes_trimmed}")

    return "\n".join(lines)

def _build_document_section(documents: list, rag_chunks: list) -> str:
    if not documents and not rag_chunks:
        return "\n=== LAB REPORTS & DOCUMENTS ===\nNo documents uploaded."

    lines = ["\n=== LAB REPORTS & DOCUMENTS (oldest → newest) ==="]

    chunks_by_doc = {}
    for chunk in rag_chunks:
        doc_id = chunk.get("document_id", "")
        if doc_id not in chunks_by_doc:
            chunks_by_doc[doc_id] = []
        chunks_by_doc[doc_id].append(chunk)

    for doc in documents:
        date_str = _fmt_date(doc.get("reportDate"))
        doc_name = doc.get("documentName", "Unknown document")
        doc_id = doc.get("id", "")
        lines.append(f"\n[{date_str}] {doc_name} ({doc.get('fileType', '?').upper()})")

        doc_chunks = chunks_by_doc.get(doc_id, [])
        if doc_chunks:
            doc_chunks.sort(key=lambda c: c.get("chunk_index", 0))
            lines.append("  --- Relevant Findings (from document text) ---")
            for chunk in doc_chunks:
                text = chunk["text"][:400].strip()
                lines.append(f"  {text}")
        elif doc.get("extractedText"):
            preview = doc["extractedText"][:600].strip()
            lines.append(f"  --- Document Content Preview ---")
            lines.append(f"  {preview}")

    return "\n".join(lines)

async def _compile_patient_context(patient, message: str) -> str:
    """Compile the full longitudinal record for a given patient."""
    try:
        patient_dict = patient.dict()
        
        records_by_type = {}
        for rec in (patient_dict.get("clinicalRecords") or []):
            ft = rec.get("fieldType", "")
            content = rec.get("content", {})
            if isinstance(content, str):
                try:
                    content = json.loads(content)
                except Exception:
                    pass
            records_by_type[ft] = content

        encounter_records = await db.clinicalrecord.find_many(
            where={
                "patientId": patient.id,
                "fieldType": "encounter"
            },
            order={"encounterDate": "asc"}
        )
        encounters = [r.dict() for r in encounter_records]

        uploaded_docs = await db.uploadeddocument.find_many(
            where={"patientId": patient.id},
            order={"reportDate": "asc"}
        )
        documents = [d.dict() for d in uploaded_docs]

        rag_chunks = []
        try:
            rag_service = DDxRagService()
            rag_chunks = rag_service.query_patient_documents(
                patient_id=patient.id,
                query_text=message,
                top_k=5
            )
        except Exception as e:
            print(f"RAG query warning in chat (non-fatal): {e}")

        profile_sec = _build_profile_section(patient_dict, records_by_type)
        timeline_sec = _build_encounter_timeline(encounters)
        doc_sec = _build_document_section(documents, rag_chunks)

        return f"""Name: {patient.name}
{profile_sec}
{timeline_sec}
{doc_sec}
"""
    except Exception as e:
        print(f"Error compiling patient context for {patient.name}: {e}")
        traceback.print_exc()
        return f"Error loading patient details: {str(e)}"

# ─── Qdrant Vector Search Service ─────────────────────────────────────────────

class DDxRagService:
    def __init__(self):
        self.qdrant_url = os.getenv("DDx_QDRANT_URL")
        self.qdrant_api_key = os.getenv("DDx_QDRANT_API_KEY")
        self.client = QdrantClient(
            url=self.qdrant_url,
            api_key=self.qdrant_api_key
        )
        self.collection_name = "ddx_clinical_knowledge"
        self.embeddings_model = CohereEmbeddings(model="embed-english-v3.0")

    async def initialize_vector_collection(self):
        """Creates a dedicated storage bucket inside cloud Qdrant if missing."""
        collections = self.client.get_collections()
        exists = any(c.name == self.collection_name for c in collections.collections)
        if not exists:
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=models.VectorParams(
                    size=1024,
                    distance=models.Distance.COSINE
                )
            )
            self.client.create_payload_index(
                collection_name=self.collection_name,
                field_name="patient_id",
                field_schema=models.PayloadSchemaType.KEYWORD,
                wait=True
            )
            return f"Collection '{self.collection_name}' initialized and indexed successfully."
        return f"Collection '{self.collection_name}' already active."

    def split_clinical_text(self, raw_text: str) -> list[str]:
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=600,
            chunk_overlap=120,
            separators=["\n\n", "\n", ".", " ", ""]
        )
        return splitter.split_text(raw_text)

    async def ingest_clinical_document(self, raw_text: str, document_metadata: dict) -> int:
        chunks = self.split_clinical_text(raw_text)
        if not chunks:
            return 0
        vectors = self.embeddings_model.embed_documents(chunks)
        qdrant_points = []
        for index, chunk in enumerate(chunks):
            point_id = str(uuid.uuid4())
            payload = {
                "text": chunk,
                "chunk_index": index,
                **document_metadata
            }
            point = models.PointStruct(
                id=point_id,
                vector=vectors[index],
                payload=payload
            )
            qdrant_points.append(point)
        self.client.upsert(
            collection_name=self.collection_name,
            points=qdrant_points
        )
        return len(qdrant_points)

    def query_patient_documents(self, patient_id: str, query_text: str, top_k: int = 10) -> list[dict]:
        query_vector = self.embeddings_model.embed_query(query_text)

        try:
            collections = self.client.get_collections()
            exists = any(c.name == self.collection_name for c in collections.collections)
            if not exists:
                return []
        except Exception:
            return []

        results = self.client.query_points(
            collection_name=self.collection_name,
            query=query_vector,
            query_filter=models.Filter(
                must=[
                    models.FieldCondition(
                        key="patient_id",
                        match=models.MatchValue(value=patient_id)
                    )
                ]
            ),
            limit=top_k,
            with_payload=True,
            score_threshold=0.35
        )

        return [
            {
                "text": r.payload.get("text", ""),
                "document_name": r.payload.get("document_name", ""),
                "document_id": r.payload.get("document_id", ""),
                "report_date": r.payload.get("report_date", ""),
                "chunk_index": r.payload.get("chunk_index", 0),
                "score": round(r.score, 4),
            }
            for r in results.points
        ]

# ─── Mapped SQL CRUD & Pipeline Operations ────────────────────────────────────

class DDxAgentService:

    @staticmethod
    async def ensure_doctor_exists(clerk_user_id: str, name: str, email: str) -> dict:
        doctor = await db.doctor.find_unique(where={"clerkUserId": clerk_user_id})
        if not doctor:
            doctor = await db.doctor.create(data={
                "clerkUserId": clerk_user_id,
                "name": name,
                "email": email,
            })
        return doctor.dict()

    @staticmethod
    async def create_patient_record(doctor_id: str, client_data: dict) -> dict:
        patient_data = client_data.get("patient_data") or client_data
        
        raw_age = patient_data.get("age")
        parsed_age = int(raw_age) if raw_age is not None and str(raw_age).isdigit() else 0

        # Generate a unique MRN if mrn is not provided
        mrn_value = patient_data.get("mrn") or patient_data.get("mrnPlaceholder") or patient_data.get("mrn_placeholder")
        if not mrn_value:
            import random
            mrn_value = f"MRN-{random.randint(10000, 99999)}"

        patient = await db.patient.create(data={
            "id": str(uuid.uuid4()), # Generate uuid explicitly since it's required as id in patient table
            "mrn": mrn_value,
            "doctorId": doctor_id,
            "name": patient_data.get("name", "Unknown Patient"),
            "age": parsed_age,
            "sex": patient_data.get("sex", "Other"),
            "mrnPlaceholder": mrn_value,
        })
        return patient.dict()

    @staticmethod
    async def get_all_patients(doctor_id: str) -> list:
        patients = await db.patient.find_many(
            where={"doctorId": doctor_id},
            order={"created_at": "desc"}
        )
        return [p.dict() for p in patients]

    @staticmethod
    async def get_patient_by_id(patient_id: str, doctor_id: str) -> dict | None:
        patient = await db.patient.find_first(
            where={"id": patient_id, "doctorId": doctor_id},
            include={"clinicalRecords": True}
        )
        return patient.dict() if patient else None

    @staticmethod
    async def add_clinical_record(patient_id: str, doctor_id: str, field_type: str, content: dict, encounter_date=None) -> dict:
        serialized_content = Json(content)

        is_session_encounter = (field_type == "encounter")
        existing = None
        if not is_session_encounter:
            existing = await db.clinicalrecord.find_first(
                where={
                    "patientId": patient_id,
                    "fieldType": field_type
                }
            )

        if existing:
            data_to_update = {
                "addedByDoctorId": doctor_id,
                "content": serialized_content,
            }
            if encounter_date:
                data_to_update["encounterDate"] = encounter_date
                
            record = await db.clinicalrecord.update(
                where={"id": existing.id},
                data=data_to_update
            )
        else:
            data_to_create = {
                "patientId": patient_id,
                "addedByDoctorId": doctor_id,
                "fieldType": field_type,
                "content": serialized_content,
            }
            if encounter_date:
                data_to_create["encounterDate"] = encounter_date
                
            record = await db.clinicalrecord.create(data=data_to_create)
            
        return record.dict()

    @staticmethod
    async def delete_patient(patient_id: str, doctor_id: str) -> dict | None:
        patient = await db.patient.find_first(
            where={"id": patient_id, "doctorId": doctor_id}
        )
        if not patient:
            return None

        deleted_patient = await db.patient.delete(
            where={"id": patient_id}
        )
        return deleted_patient.dict() if deleted_patient else None

    @staticmethod
    async def register_patient_document(patient_id: str, doctor_id: str, document_name: str, file_url: str, file_type: str, extracted_text: str | None, report_date) -> dict:
        doc = await db.uploadeddocument.create(data={
            "patientId": patient_id,
            "documentName": document_name,
            "fileUrl": file_url,
            "fileType": file_type,
            "extractedText": extracted_text,
            "reportDate": report_date,
        })
        
        if extracted_text:
            try:
                rag_service = DDxRagService()
                await rag_service.initialize_vector_collection()
                await rag_service.ingest_clinical_document(
                    raw_text=extracted_text,
                    document_metadata={
                        "patient_id": patient_id,
                        "document_id": doc.id,
                        "document_name": document_name,
                        "report_date": report_date.isoformat() if hasattr(report_date, 'isoformat') else str(report_date)
                    }
                )
            except Exception as e:
                print(f"RAG Ingestion Warning: {e}")
                
        return doc.dict()

    # Field types that are structural profile data — shown in the sidebar, NOT in the timeline
    PROFILE_FIELD_TYPES = {
        "demographics", "history", "medications", "allergies",
        "surgical_history", "family_history", "lifestyle",
        "reproductive_health", "vaccinations", "baseline_measurements",
        "chief_complaint", "examinations",
    }

    @staticmethod
    async def get_patient_timeline(patient_id: str) -> list[dict]:
        records = await db.clinicalrecord.find_many(
            where={"patientId": patient_id}
        )
        docs = await db.uploadeddocument.find_many(
            where={"patientId": patient_id}
        )

        timeline = []

        for r in records:
            if r.fieldType in DDxAgentService.PROFILE_FIELD_TYPES:
                continue
            item = r.dict()
            item["timelineType"] = "clinical_record"
            item["sortingDate"] = r.encounterDate
            timeline.append(item)

        for d in docs:
            item = d.dict()
            item["timelineType"] = "document"
            item["sortingDate"] = d.reportDate
            timeline.append(item)

        timeline.sort(
            key=lambda x: (x["sortingDate"], x.get("createdAt") or x["sortingDate"]),
            reverse=True
        )
        return timeline

    # ─── Differential Diagnosis Synthesizer ───────────────────────────────────

    @staticmethod
    async def run_differential_diagnosis(patient_id: str, doctor_id: str) -> dict:
        """Runs complete differential diagnosis clinical synthesis pipeline."""
        patient = await db.patient.find_first(
            where={"id": patient_id, "doctorId": doctor_id},
            include={"clinicalRecords": True}
        )
        if not patient:
            raise ValueError("Patient not found or unauthorized.")

        patient_dict = patient.dict()

        records_by_type = {}
        for rec in (patient_dict.get("clinicalRecords") or []):
            ft = rec.get("fieldType", "")
            content = rec.get("content", {})
            if isinstance(content, str):
                try:
                    content = json.loads(content)
                except Exception:
                    pass
            records_by_type[ft] = content

        encounter_records = await db.clinicalrecord.find_many(
            where={
                "patientId": patient_id,
                "fieldType": "encounter"
            },
            order={"encounterDate": "asc"}
        )
        encounters = [r.dict() for r in encounter_records]

        uploaded_docs = await db.uploadeddocument.find_many(
            where={"patientId": patient_id},
            order={"reportDate": "asc"}
        )
        documents = [d.dict() for d in uploaded_docs]

        query_parts = []
        if encounters:
            latest = encounters[-1]
            content = latest.get("content", {})
            if isinstance(content, str):
                try:
                    content = json.loads(content)
                except Exception:
                    content = {}
            if content.get("complaint"):
                query_parts.append(f"Patient complaint: {content['complaint']}")
            if content.get("notes"):
                query_parts.append(content["notes"][:200])

        history = records_by_type.get("history", {})
        diseases = history.get("existingDiseases", [])
        if diseases:
            condition_names = [d.get("name", "") for d in diseases if d.get("name")]
            query_parts.append(f"Known conditions: {', '.join(condition_names)}")

        meds = records_by_type.get("medications", {})
        med_list = meds.get("medications", [])
        if med_list:
            med_names = [m.get("name", "") for m in med_list if m.get("name")]
            query_parts.append(f"Current medications: {', '.join(med_names)}")

        composite_query = " | ".join(query_parts) if query_parts else "clinical findings lab results diagnosis"

        rag_chunks = []
        try:
            rag_service = DDxRagService()
            rag_chunks = rag_service.query_patient_documents(
                patient_id=patient_id,
                query_text=composite_query,
                top_k=10
            )
        except Exception as e:
            print(f"RAG query warning (non-fatal): {e}")
            rag_chunks = []

        profile_section = _build_profile_section(patient_dict, records_by_type)
        encounter_section = _build_encounter_timeline(encounters)
        document_section = _build_document_section(documents, rag_chunks)

        clinical_context = f"""{profile_section}
{encounter_section}
{document_section}

=== END OF CLINICAL RECORD ===
Total visit encounters: {len(encounters)}
Total uploaded documents: {len(documents)}
RAG-retrieved relevant document chunks: {len(rag_chunks)}
"""

        cohere_api_key = os.getenv("COHERE_API_KEY")
        if not cohere_api_key:
            raise ValueError("COHERE_API_KEY environment variable not set.")

        co = cohere.ClientV2(api_key=cohere_api_key)

        try:
            response = co.chat(
                model="command-r-plus-08-2024",
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": f"Analyze this patient's complete longitudinal clinical record and provide a structured differential diagnosis.\n\n{clinical_context}"}
                ],
                response_format={"type": "json_object"},
                temperature=0.3,
                max_tokens=4000,
            )
        except Exception as e:
            print(f"Cohere API error: {e}")
            traceback.print_exc()
            raise ValueError(f"LLM service error: {str(e)}")

        raw_text = ""
        if hasattr(response, "message") and hasattr(response.message, "content"):
            content_blocks = response.message.content
            if content_blocks and len(content_blocks) > 0:
                raw_text = content_blocks[0].text
        
        if not raw_text:
            raise ValueError("Empty response from LLM.")

        try:
            diagnosis_output = json.loads(raw_text)
        except json.JSONDecodeError as e:
            print(f"LLM returned invalid JSON: {raw_text[:500]}")
            raise ValueError(f"LLM returned invalid JSON: {str(e)}")

        rare_output = {"rare_differential": [], "rare_clinical_reasoning": "Rare disease detection failed or bypassed."}
        try:
            rare_response = co.chat(
                model="command-r-plus-08-2024",
                messages=[
                    {"role": "system", "content": RARE_DISEASE_PROMPT},
                    {"role": "user", "content": f"Analyze this patient's complete longitudinal clinical record and identify potential rare or atypical differential diagnoses.\n\n{clinical_context}"}
                ],
                response_format={"type": "json_object"},
                temperature=0.3,
                max_tokens=4000,
            )
            raw_rare_text = ""
            if hasattr(rare_response, "message") and hasattr(rare_response.message, "content"):
                rare_blocks = rare_response.message.content
                if rare_blocks and len(rare_blocks) > 0:
                    raw_rare_text = rare_blocks[0].text
            if raw_rare_text:
                rare_output = json.loads(raw_rare_text)
        except Exception as re:
            print(f"Rare Disease detection warning (non-fatal): {re}")
            traceback.print_exc()

        treatment_pathway = diagnosis_output.get("treatment_pathway") or {}
        treatment_pathway_cleaned = {
            "immediate_next_steps": treatment_pathway.get("immediate_next_steps") or [],
            "short_term_management": treatment_pathway.get("short_term_management") or [],
            "red_lines": treatment_pathway.get("red_lines") or []
        }

        try:
            session = await db.diagnosticsession.create(data={
                "patientId": patient_id,
                "doctorId": doctor_id,
                "mode": "differential_diagnosis",
                "label": f"DDx — {patient_dict.get('name', 'Patient')} — {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M')}",
                "status": "complete",
                "clinicalSnapshot": Json({
                    "encounters_count": len(encounters),
                    "documents_count": len(documents),
                    "rag_chunks_count": len(rag_chunks),
                    "profile_field_types": list(records_by_type.keys()),
                    "context_length": len(clinical_context),
                }),
                "differentialOutput": Json({
                    "standard": diagnosis_output.get("differential", []),
                    "rare": rare_output.get("rare_differential", []),
                    "rare_clinical_reasoning": rare_output.get("rare_clinical_reasoning", "")
                }),
                "redFlags": Json(diagnosis_output.get("critical_alerts", [])),
                "nextSteps": Json({
                    "recommended_workup": diagnosis_output.get("recommended_workup", []),
                    "recommended_management": diagnosis_output.get("recommended_management", []),
                    "treatment_pathway": treatment_pathway_cleaned,
                }),
            })
            session_id = session.id
        except Exception as e:
            print(f"Session persistence warning (non-fatal): {e}")
            session_id = None

        return {
            "session_id": session_id,
            "differential": diagnosis_output.get("differential", []),
            "rare_differential": rare_output.get("rare_differential", []),
            "critical_alerts": diagnosis_output.get("critical_alerts", []),
            "longitudinal_trends": diagnosis_output.get("longitudinal_trends", []),
            "recommended_workup": diagnosis_output.get("recommended_workup", []),
            "recommended_management": diagnosis_output.get("recommended_management", []),
            "treatment_pathway": treatment_pathway_cleaned,
            "clinical_reasoning": diagnosis_output.get("clinical_reasoning", ""),
            "rare_clinical_reasoning": rare_output.get("rare_clinical_reasoning", ""),
            "meta": {
                "encounters_analyzed": len(encounters),
                "documents_analyzed": len(documents),
                "rag_chunks_retrieved": len(rag_chunks),
                "model": "command-r-plus-08-2024",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        }

    # ─── Chat Assistant Service ───────────────────────────────────────────────

    @staticmethod
    async def run_chat_assistant(message: str, patient_id: str | None, doctor_id: str, history: list) -> str:
        try:
            patients = await db.patient.find_many(
                where={"doctorId": doctor_id},
                order={"created_at": "desc"}
            )
        except Exception as e:
            print(f"Error fetching doctor patients for chat roster: {e}")
            patients = []

        overview_lines = []
        if not patients:
            overview_lines.append("No patients currently registered in your roster.")
        else:
            for idx, p in enumerate(patients, 1):
                mrn_str = f" [MRN: {p.mrnPlaceholder}]" if p.mrnPlaceholder else ""
                overview_lines.append(f"{idx}. Name: {p.name} | Age: {p.age} | Sex: {p.sex}{mrn_str}")
        patients_overview = "\n".join(overview_lines)

        patient_context = ""
        if patient_id:
            try:
                patient = await db.patient.find_first(
                    where={"id": patient_id, "doctorId": doctor_id},
                    include={"clinicalRecords": True}
                )
                if patient:
                    patient_context = await _compile_patient_context(patient, message)
                else:
                    patient_context = "Selected patient not found or unauthorized."
            except Exception as e:
                print(f"Error compiling patient context for chat: {e}")
                traceback.print_exc()
                patient_context = f"Error loading patient details: {str(e)}"

        referenced_patients_list = []
        message_lower = message.lower()
        
        common_words = {
            "pain", "scan", "test", "show", "date", "drug", "care", "may", "can", "will", 
            "the", "has", "had", "was", "for", "out", "new", "old", "day", "who", "what", 
            "why", "how", "med", "lab", "bed", "boy", "sir", "doc", "run", "yes", "not",
            "patient", "patients", "record", "records", "info", "clinical", "case", "cases"
        }
        
        for p in patients:
            p_name_lower = p.name.lower()
            matches_name = False
            
            if p_name_lower in message_lower:
                matches_name = True
            else:
                parts = [part.strip() for part in p_name_lower.split() if len(part.strip()) >= 3]
                for part in parts:
                    if part in common_words:
                        continue
                    if re.search(r'\b' + re.escape(part) + r'\b', message_lower):
                        matches_name = True
                        break
            
            if matches_name:
                if not patient_id or p.id != patient_id:
                    referenced_patients_list.append(p)

        referenced_contexts = []
        for ref_p in referenced_patients_list:
            try:
                full_patient = await db.patient.find_first(
                    where={"id": ref_p.id, "doctorId": doctor_id},
                    include={"clinicalRecords": True}
                )
                if full_patient:
                    ctx = await _compile_patient_context(full_patient, message)
                    referenced_contexts.append(ctx)
            except Exception as e:
                print(f"Error fetching referenced patient {ref_p.id}: {e}")

        if referenced_contexts:
            referenced_patients_context = "\n\n".join(referenced_contexts)
        else:
            referenced_patients_context = "No other registered patients were explicitly mentioned or queried by name in the recent query."

        if not patient_context:
            patient_context = "No patient is currently selected in the clinical workspace. Operate in general clinical knowledge mode."

        system_prompt = CHAT_UNIFIED_PROMPT_TEMPLATE.format(
            patients_overview=patients_overview,
            patient_context=patient_context,
            referenced_patients_context=referenced_patients_context
        )

        cohere_api_key = os.getenv("COHERE_API_KEY")
        if not cohere_api_key:
            raise ValueError("COHERE_API_KEY environment variable not set.")

        co = cohere.ClientV2(api_key=cohere_api_key)

        messages = [{"role": "system", "content": system_prompt}]
        for turn in history:
            role = turn.get("role")
            content = turn.get("content") or turn.get("message")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": message})

        try:
            response = co.chat(
                model="command-r-plus-08-2024",
                messages=messages,
                temperature=0.3,
                max_tokens=2000,
            )
        except Exception as e:
            print(f"Cohere Chat API error: {e}")
            traceback.print_exc()
            raise ValueError(f"LLM Chat service error: {str(e)}")

        raw_text = ""
        if hasattr(response, "message") and hasattr(response.message, "content"):
            content_blocks = response.message.content
            if content_blocks and len(content_blocks) > 0:
                raw_text = content_blocks[0].text

        return raw_text or "No response received from clinical reasoning engine."