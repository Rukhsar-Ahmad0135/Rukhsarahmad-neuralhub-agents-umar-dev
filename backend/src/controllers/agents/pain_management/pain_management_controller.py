"""
Pain Management Agent controller
"""
from fastapi import HTTPException
from typing import Dict, List
from src.services.agents.pain_management import pain_management_service

def handle_chat(message: str, user_id: str, history: List = []) -> Dict:
    """
    Handle chat request for Pain Management Agent
    """
    print(f"[PainManagementController] message: \"{message}\"")
    print(f"[PainManagementController] userId: {user_id}")
    print(f"[PainManagementController] history length: {len(history)}")

    try:
        response = pain_management_service.handle_pain_chat(message, user_id, history)
        return response
    except Exception as e:
        print(f"[PainManagementController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

async def generate_clinical_summary(user_id: str) -> Dict:
    """
    Passes the userId to the service layer to generate a doctor's summary from DB logs.
    """
    try:
        summary_text = await pain_management_service.generate_summary(user_id)
        return {"summary": summary_text}
    except Exception as e:
        print(f"[PainManagementController] Summary Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))