"""
Medication Log routes
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from src.database import get_db
from src.controllers.agents.pain_management import medication_controller

router = APIRouter(prefix="/api/medications", tags=["Medication Tracking"])

@router.post("/")
async def log_medication(request: dict, db: Session = Depends(get_db)):
    return medication_controller.handle_log_medication(request, db)

@router.get("/{user_id}/notifications")
async def get_notifications(user_id: str, db: Session = Depends(get_db)):
    return medication_controller.handle_get_notifications(user_id, db)

@router.get("/{user_id}")
async def get_user_medications(user_id: str, db: Session = Depends(get_db)):
    return medication_controller.handle_get_medications(user_id, db)