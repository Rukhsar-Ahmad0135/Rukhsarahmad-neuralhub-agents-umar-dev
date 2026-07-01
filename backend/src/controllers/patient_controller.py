"""
Patient controller for handling patient-related requests
"""
from fastapi import UploadFile, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import Dict, List

from src.services import patient_service
from src.database import get_db


async def handle_upload(
    file: UploadFile,
    user_id: str,
    db: Session = Depends(get_db)
) -> Dict:
    """
    Handle patient document upload
    
    Args:
        file: Uploaded file
        user_id: User ID
        db: Database session
        
    Returns:
        Upload result
    """
    print("\n[PatientController] handleUpload")
    print(f"[PatientController] file: {file.filename}, {file.content_type}")
    print(f"[PatientController] userId: {user_id}")
    
    result = await patient_service.upload_patient_document(file, user_id, db)
    return result


def handle_get_documents(
    user_id: str,
    db: Session = Depends(get_db)
) -> Dict:
    """
    Get all documents for a patient
    
    Args:
        user_id: User ID
        db: Database session
        
    Returns:
        Dictionary with list of documents
    """
    print(f"[PatientController] getDocuments userId={user_id}")
    
    pdfs = patient_service.get_patient_documents(user_id, db)
    
    return {"pdfs": pdfs}
