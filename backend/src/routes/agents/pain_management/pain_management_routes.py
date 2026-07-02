"""
Pain Management Agent routes
"""
from fastapi import APIRouter, Query
from typing import List, Optional
from pydantic import BaseModel
from src.controllers.agents.pain_management import pain_management_controller

router = APIRouter(tags=["Pain Management Agent"])

class ConversationMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    userId: str
    history: Optional[List[ConversationMessage]] = []

# NEW: Request model for the summary endpoint
class SummaryRequest(BaseModel):
    history: List[ConversationMessage]

@router.post("/chat")
async def chat(request: ChatRequest):
    """
    Chat endpoint for Pain Management Agent
    - Accepts full conversation history for memory
    - Detects red flag symptoms
    - Asks location-specific follow up questions
    """
    return pain_management_controller.handle_chat(
        request.message, 
        request.userId, 
        request.history
    )


@router.get("/summary")
async def get_summary(userId: str):
    """
    Generates a 3-bullet-point clinical summary for a doctor 
    pulling directly from the PostgreSQL pain_logs table.
    """
    return await pain_management_controller.generate_clinical_summary(userId)

@router.get("/tips")
async def get_self_care_tips(
    pain_type: str = Query(..., description="Type or location of pain (e.g., lower back, knee)")
):
    """
    Retrieves self-care tips using RAG based on the patient's specific pain type.
    """
    return await pain_management_controller.get_self_care_tips(pain_type)