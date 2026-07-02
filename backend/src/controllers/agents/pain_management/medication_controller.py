"""
Medication Log controller
"""
from fastapi import HTTPException
from typing import Dict, List
from src.services.agents.pain_management import medication_service


def handle_log_medication(request: dict, db) -> Dict:
    print(f"[MedicationController] log_medication: {request}")
    try:
        return medication_service.log_medication_entry(request, db)
    except Exception as e:
        print(f"[MedicationController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def handle_get_notifications(user_id: str, db) -> List:
    print(f"[MedicationController] get_notifications: {user_id}")
    try:
        return medication_service.get_notifications(user_id, db)
    except Exception as e:
        print(f"[MedicationController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def handle_get_medications(user_id: str, db) -> List:
    print(f"[MedicationController] get_medications: {user_id}")
    try:
        return medication_service.get_medication_logs(user_id, db)
    except Exception as e:
        print(f"[MedicationController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))