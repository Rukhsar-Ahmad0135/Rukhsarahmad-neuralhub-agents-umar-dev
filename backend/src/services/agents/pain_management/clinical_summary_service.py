"""
Clinical Summary service
"""
import uuid
from datetime import datetime
from typing import Dict, List
from cohere import ClientV2 as CohereClient
from src.database import SessionLocal, ClinicalSummary, PainLog, TreatmentLog
from src.config import get_settings

settings = get_settings()


def save_clinical_summary(request: dict) -> Dict:
    """Save a clinical summary entry"""
    print(f"[ClinicalSummary] Saving for userId: {request.get('userId')}")

    db = SessionLocal()
    try:
        entry = ClinicalSummary(
            id=str(uuid.uuid4()),
            userId=request.get("userId"),
            doctorConsulted=request.get("doctorConsulted", False),
            testsRun=request.get("testsRun", ""),
            diagnosisType=request.get("diagnosisType", ""),
            diagnosisDetails=request.get("diagnosisDetails", ""),
            treatmentPlan=request.get("treatmentPlan", ""),
            prescribedMeds=request.get("prescribedMeds", ""),
            instructions=request.get("instructions", ""),
            followUpDate=request.get("followUpDate", ""),
            createdAt=datetime.utcnow()
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)

        print(f"[ClinicalSummary] Saved with id: {entry.id}")
        return {
            "success": True,
            "message": "Clinical summary saved successfully",
            "id": entry.id
        }
    except Exception as e:
        db.rollback()
        print(f"[ClinicalSummary] Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()


def get_summary_history(user_id: str) -> Dict:
    """Get all clinical summaries for a user"""
    print(f"[ClinicalSummary] Getting history for userId: {user_id}")

    db = SessionLocal()
    try:
        summaries = db.query(ClinicalSummary)\
            .filter(ClinicalSummary.userId == user_id)\
            .order_by(ClinicalSummary.createdAt.desc())\
            .all()

        entries = [
            {
                "id": s.id,
                "doctorConsulted": s.doctorConsulted,
                "testsRun": s.testsRun,
                "diagnosisType": s.diagnosisType,
                "diagnosisDetails": s.diagnosisDetails,
                "treatmentPlan": s.treatmentPlan,
                "prescribedMeds": s.prescribedMeds,
                "instructions": s.instructions,
                "followUpDate": s.followUpDate,
                "createdAt": s.createdAt.isoformat()
            }
            for s in summaries
        ]

        return {
            "success": True,
            "entries": entries,
            "total": len(entries)
        }
    except Exception as e:
        print(f"[ClinicalSummary] Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()


def generate_doctor_report(request: dict) -> Dict:
    """Generate a printable doctor visit report using AI"""
    user_id = request.get("userId")
    print(f"[ClinicalSummary] Generating report for userId: {user_id}")

    db = SessionLocal()
    try:
        # Get last 7 pain logs
        pain_logs = db.query(PainLog)\
            .filter(PainLog.userId == user_id)\
            .order_by(PainLog.createdAt.desc())\
            .limit(7)\
            .all()

        # Get last 5 treatment logs
        treatment_logs = db.query(TreatmentLog)\
            .filter(TreatmentLog.userId == user_id)\
            .order_by(TreatmentLog.createdAt.desc())\
            .limit(5)\
            .all()

        # Get latest clinical summary
        clinical = db.query(ClinicalSummary)\
            .filter(ClinicalSummary.userId == user_id)\
            .order_by(ClinicalSummary.createdAt.desc())\
            .first()

        # Build context for AI
        pain_summary = ""
        if pain_logs:
            pain_summary = "PAIN DIARY (last 7 entries):\n"
            for log in pain_logs:
                pain_summary += f"- Date: {log.createdAt.strftime('%b %d')}, Location: {log.location}, Score: {log.painScore}/10, Sleep: {log.sleepImpact}, Mobility: {log.mobilityImpact}\n"

        treatment_summary = ""
        if treatment_logs:
            treatment_summary = "TREATMENT LOG:\n"
            for t in treatment_logs:
                treatment_summary += f"- {t.interventionType}: {t.medicineName or 'N/A'}, Pain before: {t.painBefore}/10, after: {t.painAfter}/10, Efficacy: {t.efficacyScore}/10\n"

        clinical_summary = ""
        if clinical:
            clinical_summary = f"""CLINICAL NOTES:
- Doctor consulted: {clinical.doctorConsulted}
- Tests run: {clinical.testsRun}
- Diagnosis: {clinical.diagnosisDetails}
- Treatment plan: {clinical.treatmentPlan}
- Prescribed medications: {clinical.prescribedMeds}
- Instructions: {clinical.instructions}
"""

        prompt = f"""You are a medical assistant generating a concise doctor visit summary report.

Based on the following patient data, generate a clear, professional, and printable summary that the patient can bring to their next doctor's appointment.

{pain_summary}

{treatment_summary}

{clinical_summary}

Generate a structured report with these sections:
1. Pain Overview (patterns, locations, average scores)
2. Treatment History (what was tried and how effective)
3. Current Status (is pain improving, worsening, or stable)
4. Key Points for Doctor (what the doctor should know)
5. Questions to Ask Doctor (suggested questions based on the data)

Keep it concise, clear, and patient-friendly. Use plain language."""

        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)
        response = cohere_client.chat(
            model="command-r-plus-08-2024",
            messages=[
                {"role": "user", "content": prompt}
            ]
        )

        report = ""
        if response.message and response.message.content:
            for block in response.message.content:
                if hasattr(block, 'text'):
                    report = block.text
                    break

        return {
            "success": True,
            "report": report,
            "generatedAt": datetime.utcnow().isoformat()
        }

    except Exception as e:
        print(f"[ClinicalSummary] Error generating report: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()