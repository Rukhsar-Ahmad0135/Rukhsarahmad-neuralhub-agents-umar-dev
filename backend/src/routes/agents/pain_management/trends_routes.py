"""
Trends routes
"""
from fastapi import APIRouter, Query
from src.controllers.agents.pain_management import trends_controller

router = APIRouter(prefix="/api/trends", tags=["Treatment Trends"])

@router.get("/{user_id}/pain-history")
async def get_pain_history(user_id: str, days: int = 7):
    return trends_controller.handle_get_pain_history(user_id, days)

@router.get("/{user_id}/treatment-efficacy")
async def get_treatment_efficacy(user_id: str):
    return trends_controller.handle_get_treatment_efficacy(user_id)