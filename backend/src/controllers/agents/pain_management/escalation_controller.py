"""
Escalation controller
"""
from fastapi import HTTPException
from typing import List
from src.services.agents.pain_management import escalation_service

def handle_get_pending(db) -> List:
    print(f"[EscalationController] get_pending")
    try:
        return escalation_service.get_pending_escalations(db)
    except Exception as e:
        print(f"[EscalationController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

def handle_resolve(case_id: str, db) -> dict:
    print(f"[EscalationController] resolve: {case_id}")
    try:
        return escalation_service.resolve_escalation(case_id, db)
    except Exception as e:
        print(f"[EscalationController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))