"""
Clinical Summary routes
"""
from fastapi import APIRouter, Query
from src.controllers.agents.pain_management import clinical_summary_controller

router = APIRouter(tags=["Pain Management Agent"])


@router.post("/clinical-summary/save")
async def save_summary(request: dict):
    """Save a clinical summary entry"""
    return clinical_summary_controller.handle_save_summary(request)


@router.get("/clinical-summary/history")
async def get_summary_history(
    userId: str = Query(..., description="User ID")
):
    """Get clinical summary history"""
    return clinical_summary_controller.handle_get_history(userId)


@router.post("/clinical-summary/generate-report")
async def generate_report(request: dict):
    """Generate a printable doctor visit report using AI"""
    return clinical_summary_controller.handle_generate_report(request)