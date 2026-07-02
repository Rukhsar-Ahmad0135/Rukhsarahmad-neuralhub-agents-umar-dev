"""
Clinical Summary controller
"""
from fastapi import HTTPException
from typing import Dict
from src.services.agents.pain_management import clinical_summary_service


def handle_save_summary(request: dict) -> Dict:
    print(f"[ClinicalSummaryController] save_summary: {request}")
    try:
        return clinical_summary_service.save_clinical_summary(request)
    except Exception as e:
        print(f"[ClinicalSummaryController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def handle_get_history(user_id: str) -> Dict:
    print(f"[ClinicalSummaryController] get_history: {user_id}")
    try:
        return clinical_summary_service.get_summary_history(user_id)
    except Exception as e:
        print(f"[ClinicalSummaryController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def handle_generate_report(request: dict) -> Dict:
    print(f"[ClinicalSummaryController] generate_report for userId: {request.get('userId')}")
    try:
        return clinical_summary_service.generate_doctor_report(request)
    except Exception as e:
        print(f"[ClinicalSummaryController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))