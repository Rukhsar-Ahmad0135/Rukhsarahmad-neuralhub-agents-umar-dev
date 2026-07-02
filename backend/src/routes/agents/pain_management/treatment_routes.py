"""
Treatment & Intervention Tracking routes
"""
from fastapi import APIRouter, Query
from src.controllers.agents.pain_management import treatment_controller

router = APIRouter(tags=["Pain Management Agent"])

@router.post("/treatment/log")
async def log_treatment(request: dict):
    """Log a new treatment/intervention entry"""
    return treatment_controller.handle_log_treatment(request)

@router.get("/treatment/history")
async def get_treatment_history(
    userId: str = Query(..., description="User ID")
):
    """Get treatment history for a user"""
    return treatment_controller.handle_get_history(userId)