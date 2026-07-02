"""
Patient routes for document management
"""
from fastapi import APIRouter, UploadFile, File, Form, Depends
from sqlalchemy.orm import Session

from src.controllers import patient_controller
from src.database import get_db

router = APIRouter(tags=["Patients"])


@router.post("/upload/")
async def upload_pdf(
    file: UploadFile = File(...),
    userId: str = Form(...),
    db: Session = Depends(get_db)
):
    """
    Upload a patient PDF document
    
    - Uploads to Cloudinary
    - Saves record to database
    - Enqueues background job for processing
    """
    return await patient_controller.handle_upload(file, userId, db)


@router.get("/pdfs/{userId}")
async def get_pdfs(
    userId: str,
    db: Session = Depends(get_db)
):
    """
    Get all PDFs for a user
    """
    return patient_controller.handle_get_documents(userId, db)
