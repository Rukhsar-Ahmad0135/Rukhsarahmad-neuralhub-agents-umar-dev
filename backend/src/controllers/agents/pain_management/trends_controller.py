"""
Trends controller
"""
from fastapi import HTTPException
from typing import Dict
from src.services.agents.pain_management import trends_service

def handle_get_pain_history(user_id: str, days: int) -> Dict:
    print(f"[TrendsController] pain_history: {user_id} days: {days}")
    try:
        return trends_service.get_pain_history(user_id, days)
    except Exception as e:
        print(f"[TrendsController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

def handle_get_treatment_efficacy(user_id: str) -> Dict:
    print(f"[TrendsController] treatment_efficacy: {user_id}")
    try:
        return trends_service.get_treatment_efficacy(user_id)
    except Exception as e:
        print(f"[TrendsController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))