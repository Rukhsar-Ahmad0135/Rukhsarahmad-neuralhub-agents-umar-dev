# backend/src/controllers/agents/ddx_agent_controller.py
from fastapi import HTTPException, Request, UploadFile
from src.services.agents.ddx_agent_service import DDxAgentService

class DDxAgentController:

    @staticmethod
    async def handle_sync_doctor(payload: dict) -> dict:
        clerk_user_id = payload.get("clerk_user_id")
        name = payload.get("name")
        email = payload.get("email")
        if not clerk_user_id or not email:
            raise HTTPException(status_code=400, detail="Missing doctor identity data.")
        doctor = await DDxAgentService.ensure_doctor_exists(clerk_user_id, name, email)
        return {"status": "success", "data": doctor}

    @staticmethod
    async def handle_create_patient(payload: dict) -> dict:
        doctor_id = payload.get("doctor_id")
        patient_data = payload.get("patient_data")
        if not doctor_id or not patient_data:
            raise HTTPException(status_code=400, detail="Missing doctor context or patient data.")
        patient = await DDxAgentService.create_patient_record(doctor_id, patient_data)
        return {"status": "success", "data": patient}

    @staticmethod
    async def handle_get_doctor_patients(doctor_id: str) -> dict:
        if not doctor_id:
            raise HTTPException(status_code=400, detail="Doctor ID required.")
        patients = await DDxAgentService.get_all_patients(doctor_id)
        return {"status": "success", "count": len(patients), "data": patients}

    @staticmethod
    async def handle_get_patient(patient_id: str, doctor_id: str) -> dict:
        patient = await DDxAgentService.get_patient_by_id(patient_id, doctor_id)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found.")
        return {"status": "success", "data": patient}

    @staticmethod
    async def handle_add_clinical_record(patient_id: str, payload: dict) -> dict:
        doctor_id = payload.get("doctor_id")
        field_type = payload.get("field_type")
        content = payload.get("content")
        encounter_date_str = payload.get("encounter_date")
        
        if not all([doctor_id, field_type, content]):
            raise HTTPException(status_code=400, detail="Missing record data.")
            
        parsed_encounter_date = None
        if encounter_date_str:
            from datetime import datetime, timezone
            try:
                clean_date_str = str(encounter_date_str)
                if clean_date_str.endswith('Z'):
                    clean_date_str = clean_date_str[:-1] + '+00:00'
                parsed_encounter_date = datetime.fromisoformat(clean_date_str).astimezone(timezone.utc)
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Invalid format for encounter_date: {e}")
                
        record = await DDxAgentService.add_clinical_record(
            patient_id=patient_id,
            doctor_id=doctor_id,
            field_type=field_type,
            content=content,
            encounter_date=parsed_encounter_date
        )
        return {"status": "success", "data": record}

    @staticmethod
    async def handle_delete_patient(patient_id: str, doctor_id: str) -> dict:
        if not patient_id or not doctor_id:
            raise HTTPException(status_code=400, detail="Missing identifiers.")
        deleted = await DDxAgentService.delete_patient(patient_id, doctor_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Patient not found or unauthorized.")
        return {"status": "success", "message": "Patient deleted successfully.", "data": deleted}

    @staticmethod
    async def handle_register_patient_document(patient_id: str, payload: dict) -> dict:
        doctor_id = payload.get("doctor_id")
        document_name = payload.get("document_name")
        file_url = payload.get("file_url")
        file_type = payload.get("file_type")
        extracted_text = payload.get("extracted_text")
        report_date = payload.get("report_date")
        
        if not all([doctor_id, document_name, file_url, file_type, report_date]):
            raise HTTPException(status_code=400, detail="Missing required document metadata.")
            
        from datetime import datetime, timezone
        try:
            # Enforce explicit UTC normalization of report_date string
            clean_date_str = str(report_date)
            if clean_date_str.endswith('Z'):
                clean_date_str = clean_date_str[:-1] + '+00:00'
            parsed_date = datetime.fromisoformat(clean_date_str).astimezone(timezone.utc)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid ISO format for report_date: {e}")

        doc = await DDxAgentService.register_patient_document(
            patient_id=patient_id,
            doctor_id=doctor_id,
            document_name=document_name,
            file_url=file_url,
            file_type=file_type,
            extracted_text=extracted_text,
            report_date=parsed_date
        )
        return {"status": "success", "data": doc}

    @staticmethod
    async def handle_get_patient_timeline(patient_id: str) -> dict:
        if not patient_id:
            raise HTTPException(status_code=400, detail="Patient ID required.")
        timeline = await DDxAgentService.get_patient_timeline(patient_id)
        return {"status": "success", "count": len(timeline), "data": timeline}

    @staticmethod
    async def handle_upload_document(
        patient_id: str,
        request: Request,
        file: UploadFile,
        doctor_id: str,
        report_date: str
    ) -> dict:
        import os
        import uuid
        import io
        import pypdf
        from datetime import datetime, timezone
        
        # 1. Parse report_date
        try:
            clean_date_str = str(report_date)
            if clean_date_str.endswith('Z'):
                clean_date_str = clean_date_str[:-1] + '+00:00'
            parsed_date = datetime.fromisoformat(clean_date_str).astimezone(timezone.utc)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid ISO format for report_date: {e}")

        # 2. Read file bytes and save to uploaded_files
        try:
            file_bytes = await file.read()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read upload stream: {e}")

        file_extension = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}_{file.filename}"
        
        os.makedirs("uploaded_files", exist_ok=True)
        file_path = os.path.join("uploaded_files", unique_filename)
        
        try:
            with open(file_path, "wb") as f:
                f.write(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to write file locally: {e}")

        # 3. Extract text content based on file extension
        extracted_text = ""
        file_type = file_extension.lower().replace(".", "")
        if not file_type:
            file_type = "unknown"

        if file_type == "pdf":
            try:
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                pages_text = []
                for page in reader.pages:
                    pt = page.extract_text()
                    if pt:
                        pages_text.append(pt)
                extracted_text = "\n".join(pages_text)
            except Exception as e:
                print(f"Error parsing PDF text: {e}")
                extracted_text = f"PDF text extraction failed: {e}"
        elif file_type in ["txt", "md", "csv", "json"]:
            try:
                extracted_text = file_bytes.decode("utf-8", errors="ignore")
            except Exception as e:
                extracted_text = f"Text decoding failed: {e}"
        else:
            extracted_text = f"Uploaded file: {file.filename}"

        # 4. Construct file static asset URL
        file_url = f"{request.base_url}uploaded_files/{unique_filename}"

        # 5. Index into Prisma and Qdrant RAG service
        doc = await DDxAgentService.register_patient_document(
            patient_id=patient_id,
            doctor_id=doctor_id,
            document_name=file.filename,
            file_url=file_url,
            file_type=file_type,
            extracted_text=extracted_text,
            report_date=parsed_date
        )

        return {"status": "success", "data": doc}

    @staticmethod
    async def handle_run_diagnosis(patient_id: str, payload: dict) -> dict:
        doctor_id = payload.get("doctor_id")
        if not doctor_id:
            raise HTTPException(status_code=400, detail="Missing doctor_id context.")
        try:
            result = await DDxAgentService.run_differential_diagnosis(patient_id, doctor_id)
            return {"status": "success", "data": result}
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except Exception as e:
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"Diagnostic synthesis failed: {str(e)}")

    @staticmethod
    async def handle_chat_assistant(payload: dict) -> dict:
        message = payload.get("message")
        patient_id = payload.get("patient_id")
        doctor_id = payload.get("doctor_id")
        history = payload.get("history", [])

        if not doctor_id:
            raise HTTPException(status_code=400, detail="Missing doctor_id context.")
        if not message:
            raise HTTPException(status_code=400, detail="Missing message content.")

        try:
            reply = await DDxAgentService.run_chat_assistant(
                message=message,
                patient_id=patient_id,
                doctor_id=doctor_id,
                history=history
            )
            return {"status": "success", "data": {"reply": reply}}
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except Exception as e:
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"Chat assistant error: {str(e)}")