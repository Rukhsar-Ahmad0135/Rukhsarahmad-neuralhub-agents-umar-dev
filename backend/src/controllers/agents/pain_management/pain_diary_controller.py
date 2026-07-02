"""
Pain Diary controller
"""
from fastapi import HTTPException
from typing import Dict
from src.services.agents.pain_management import pain_diary_service


def handle_log_pain(request: dict) -> Dict:
    print(f"[PainDiaryController] log_pain: {request}")
    try:
        return pain_diary_service.log_pain_entry(request)
    except Exception as e:
        print(f"[PainDiaryController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def handle_get_history(user_id: str) -> Dict:
    print(f"[PainDiaryController] get_history: {user_id}")
    try:
        return pain_diary_service.get_pain_history(user_id)
    except Exception as e:
        print(f"[PainDiaryController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))