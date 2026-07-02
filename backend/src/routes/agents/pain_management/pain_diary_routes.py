"""
Pain Diary routes
"""
from fastapi import APIRouter, Query
from src.controllers.agents.pain_management import pain_diary_controller

router = APIRouter(tags=["Pain Management Agent"])


@router.post("/diary/log")
async def log_pain(request: dict):
    """Log a new pain diary entry"""
    return pain_diary_controller.handle_log_pain(request)


@router.get("/diary/history")
async def get_pain_history(
    userId: str = Query(..., description="User ID")
):
    """Get pain diary history for a user"""
    return pain_diary_controller.handle_get_history(userId)