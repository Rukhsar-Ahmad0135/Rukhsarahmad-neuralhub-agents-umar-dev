# backend/src/routes/agents/ddx_agent_routes.py
from fastapi import APIRouter, UploadFile, File, Form, Request
from src.controllers.agents.ddx_agent_controller import DDxAgentController

router = APIRouter()

@router.post("/doctor/sync")
async def sync_doctor(payload: dict):
    return await DDxAgentController.handle_sync_doctor(payload)

@router.post("/patients")
async def create_patient(payload: dict):
    return await DDxAgentController.handle_create_patient(payload)

@router.get("/patients/{doctor_id}")
async def get_patients(doctor_id: str):
    return await DDxAgentController.handle_get_doctor_patients(doctor_id)

@router.get("/patient/{patient_id}/timeline")
async def get_patient_timeline(patient_id: str):
    return await DDxAgentController.handle_get_patient_timeline(patient_id)

@router.post("/patient/{patient_id}/documents")
async def register_patient_document(patient_id: str, payload: dict):
    return await DDxAgentController.handle_register_patient_document(patient_id, payload)

@router.post("/patient/{patient_id}/upload")
async def upload_patient_document(
    patient_id: str,
    request: Request,
    file: UploadFile = File(...),
    doctor_id: str = Form(...),
    report_date: str = Form(...)
):
    return await DDxAgentController.handle_upload_document(
        patient_id=patient_id,
        request=request,
        file=file,
        doctor_id=doctor_id,
        report_date=report_date
    )

@router.post("/patient/{patient_id}/records")
async def add_clinical_record(patient_id: str, payload: dict):
    return await DDxAgentController.handle_add_clinical_record(patient_id, payload)

@router.get("/patient/{patient_id}/{doctor_id}")
async def get_patient(patient_id: str, doctor_id: str):
    return await DDxAgentController.handle_get_patient(patient_id, doctor_id)

@router.delete("/patient/{patient_id}/{doctor_id}")
async def delete_patient(patient_id: str, doctor_id: str):
    return await DDxAgentController.handle_delete_patient(patient_id, doctor_id)

@router.post("/patient/{patient_id}/diagnose")
async def run_patient_diagnosis(patient_id: str, payload: dict):
    return await DDxAgentController.handle_run_diagnosis(patient_id, payload)

@router.post("/chat")
async def chat_assistant(payload: dict):
    return await DDxAgentController.handle_chat_assistant(payload)