"""
Medical RAG routes
"""
from fastapi import APIRouter, Query

from src.controllers.agents import medical_rag_controller

router = APIRouter(tags=["Medical RAG"])


@router.get("/chat")
async def chat(
    question: str = Query(..., description="User question"),
    userId: str = Query(..., description="User ID")
):
    """
    Chat endpoint with Medical RAG
    
    - Retrieves context from Qdrant vector store
    - Generates response using Cohere LLM
    """
    return medical_rag_controller.handle_chat(question, userId)
