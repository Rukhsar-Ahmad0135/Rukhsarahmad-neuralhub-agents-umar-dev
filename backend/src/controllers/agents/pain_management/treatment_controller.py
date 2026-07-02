"""
Treatment & Intervention Tracking controller
"""
from fastapi import HTTPException
from typing import Dict
from src.services.agents.pain_management import treatment_service


def handle_log_treatment(request: dict) -> Dict:
    print(f"[TreatmentController] log_treatment: {request}")
    try:
        return treatment_service.log_treatment_entry(request)
    except Exception as e:
        print(f"[TreatmentController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def handle_get_history(user_id: str) -> Dict:
    print(f"[TreatmentController] get_history: {user_id}")
    try:
        return treatment_service.get_treatment_history(user_id)
    except Exception as e:
        print(f"[TreatmentController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))