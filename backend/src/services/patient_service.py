"""
Patient service for managing patient data and documents
"""
from sqlalchemy.orm import Session
from typing import List, Dict
import uuid
from fastapi import UploadFile, HTTPException

from src.database import Pdf
from src.services.media_service import upload_to_cloudinary
from src.queue import enqueue_file_processing


async def upload_patient_document(
    file: UploadFile,
    user_id: str,
    db: Session
) -> Dict:
    """
    Upload a patient document (PDF)
    
    Args:
        file: The uploaded file
        user_id: User ID
        db: Database session
        
    Returns:
        Dictionary with upload result
    """
    print("\n[PatientService] Upload document")
    print(f"[PatientService] file: {file.filename}, {file.content_type}")
    print(f"[PatientService] userId: {user_id}")
    
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    if not user_id:
        raise HTTPException(status_code=400, detail="Missing userId")
    
    try:
        # Upload to Cloudinary
        pdf_url, public_id = await upload_to_cloudinary(file)
        
        # Save to database
        print(f"[PatientService] Saving DB record userId={user_id} url={pdf_url}")
        db_record = Pdf(
            id=str(uuid.uuid4()),
            userId=user_id,
            pdfUrl=pdf_url,
            originalName=file.filename or "unknown.pdf"
        )
        db.add(db_record)
        db.commit()
        db.refresh(db_record)
        print(f"[PatientService] DB record created id={db_record.id}")
        
        # Enqueue processing job
        job_id = enqueue_file_processing(
            file_path=pdf_url,
            original_name=file.filename or "unknown.pdf",
            user_id=user_id
        )
        print(f"[PatientService] RQ job queued id={job_id}")
        
        return {
            "message": f"{file.filename} uploaded.",
            "pdfUrl": pdf_url,
            "jobId": job_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[PatientService] Unexpected error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def get_patient_documents(user_id: str, db: Session) -> List[Dict]:
    """
    Get all documents for a patient
    
    Args:
        user_id: User ID
        db: Database session
        
    Returns:
        List of document records
    """
    print(f"[PatientService] Get documents for userId={user_id}")
    
    pdfs = db.query(Pdf).filter(Pdf.userId == user_id).order_by(Pdf.id.desc()).all()
    print(f"[PatientService] Found {len(pdfs)} documents")
    
    return [
        {
            "id": pdf.id,
            "userId": pdf.userId,
            "pdfUrl": pdf.pdfUrl,
            "originalName": pdf.originalName
        }
        for pdf in pdfs
    ]
