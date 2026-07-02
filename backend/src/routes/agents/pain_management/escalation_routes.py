"""
Escalation routes
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from src.database import get_db
from src.controllers.agents.pain_management import escalation_controller

router = APIRouter(prefix="/api/escalations", tags=["Emergency Escalation"])

@router.get("/pending")
async def get_pending_escalations(db: Session = Depends(get_db)):
    return escalation_controller.handle_get_pending(db)

@router.put("/{case_id}/resolve")
async def resolve_escalation(case_id: str, db: Session = Depends(get_db)):
    return escalation_controller.handle_resolve(case_id, db)