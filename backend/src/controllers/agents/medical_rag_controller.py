"""
Medical RAG controller for handling RAG chat requests
"""
from fastapi import HTTPException
from typing import Dict

from src.services.agents import medical_rag_service


def handle_chat(question: str, user_id: str) -> Dict:
    """
    Handle chat request with medical RAG
    
    Args:
        question: User's question
        user_id: User ID
        
    Returns:
        Chat response dictionary
    """
    print(f"[MedicalRAGController] chat")
    print(f"[MedicalRAGController] question: \"{question}\"")
    print(f"[MedicalRAGController] userId: {user_id}")
    
    try:
        response = medical_rag_service.chat_with_medical_rag(question, user_id)
        return response
    except Exception as e:
        print(f"[MedicalRAGController] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
