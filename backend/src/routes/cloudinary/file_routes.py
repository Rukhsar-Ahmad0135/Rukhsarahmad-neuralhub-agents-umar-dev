"""
Shared Cloudinary file upload routes
Handles file uploads, retrieval, and deletion for any file type
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Query
from typing import List, Optional
import cloudinary
import cloudinary.uploader
from src.config import get_settings
from src.generated.prisma import Prisma

router = APIRouter(prefix="/api/cloudinary", tags=["Cloudinary"])

settings = get_settings()

# Configure Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET
)


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    fileType: str = Form(...),
    userId: Optional[str] = Form(None),
    folder: str = Form("shared-uploads"),
    agentName: Optional[str] = Form(None)
):
    """
    Upload a file to Cloudinary
    
    **Parameters:**
    - `file`: The file to upload
    - `fileType`: Type of file (pdf, image, video, etc.)
    - `userId`: Optional user ID to associate with the file
    - `folder`: Cloudinary folder path (default: "shared-uploads")
    - `agentName`: Optional agent name to associate with the file
    
    **Returns:**
    - `url`: Secure URL of the uploaded file
    - `publicId`: Cloudinary public ID for the file
    - `fileType`: Type of the uploaded file
    - `originalName`: Original filename
    """
    print(f"[Cloudinary Upload] Starting upload - File: {file.filename}, Type: {fileType}, Agent: {agentName}")
    
    try:
        # Read file content
        file_content = await file.read()
        print(f"[Cloudinary Upload] Read {len(file_content)} bytes")
        
        # Determine resource type based on file type
        resource_type = "raw"  # Default for PDFs, documents
        if fileType.startswith("image"):
            resource_type = "image"
        elif fileType.startswith("video"):
            resource_type = "video"
        
        # Upload to Cloudinary
        result = cloudinary.uploader.upload(
            file_content,
            resource_type=resource_type,
            folder=folder,
            use_filename=True,
            unique_filename=True
        )
        
        print(f"[Cloudinary Upload] Success - URL: {result['secure_url']}")
        
        # If userId provided and fileType is pdf, save to database
        if userId and fileType == "application/pdf":
            db = Prisma()
            try:
                await db.connect()
                await db.pdf.create(
                    data={
                        "userId": userId,
                        "pdfUrl": result["secure_url"],
                        "originalName": file.filename or "unknown.pdf",
                        "agentName": agentName
                    }
                )
                print(f"[Cloudinary Upload] PDF record saved to database for user {userId}, agent {agentName}")
            except Exception as db_error:
                print(f"[Cloudinary Upload] Database save failed: {str(db_error)}")
            finally:
                await db.disconnect()
        
        return {
            "success": True,
            "url": result["secure_url"],
            "publicId": result["public_id"],
            "fileType": fileType,
            "originalName": file.filename,
            "bytes": result.get("bytes", 0),
            "agentName": agentName
        }
        
    except Exception as e:
        print(f"[Cloudinary Upload] Failed: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Upload failed: {str(e)}"
        )


@router.get("/files/{userId}")
async def get_user_files(
    userId: str,
    fileType: Optional[str] = Query(None, description="Filter by file type (e.g., 'application/pdf')")
):
    """
    Get all files for a specific user
    
    **Parameters:**
    - `userId`: User ID to fetch files for
    - `fileType`: Optional filter by file type
    
    **Returns:**
    - List of file records with URLs and metadata
    """
    print(f"[Cloudinary Get] Fetching files for user: {userId}")
    
    try:
        db = Prisma()
        await db.connect()
        
        try:
            # Currently only PDFs are stored in database
            # You can extend this to store other file types
            pdfs = await db.pdf.find_many(
                where={"userId": userId},
                order={"id": "desc"}
            )
            
            files = [
                {
                    "id": pdf.id,
                    "url": pdf.pdfUrl,
                    "originalName": pdf.originalName,
                    "fileType": "application/pdf",
                    "userId": pdf.userId,
                    "agentName": pdf.agentName
                }
                for pdf in pdfs
            ]
            
            print(f"[Cloudinary Get] Found {len(files)} files")
            
            return {
                "success": True,
                "count": len(files),
                "files": files
            }
            
        finally:
            await db.disconnect()
            
    except Exception as e:
        print(f"[Cloudinary Get] Failed: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch files: {str(e)}"
        )


@router.get("/files/{userId}/{agentName}")
async def get_user_files_by_agent(
    userId: str,
    agentName: str,
    fileType: Optional[str] = Query(None, description="Filter by file type (e.g., 'application/pdf')")
):
    """
    Get all files for a specific user filtered by agent name
    
    **Parameters:**
    - `userId`: User ID to fetch files for
    - `agentName`: Agent name to filter by
    - `fileType`: Optional filter by file type
    
    **Returns:**
    - List of file records with URLs and metadata filtered by agent
    """
    print(f"[Cloudinary Get] Fetching files for user: {userId}, agent: {agentName}")
    
    try:
        db = Prisma()
        await db.connect()
        
        try:
            # Query PDFs filtered by userId and agentName
            pdfs = await db.pdf.find_many(
                where={
                    "userId": userId,
                    "agentName": agentName
                },
                order={"id": "desc"}
            )
            
            files = [
                {
                    "id": pdf.id,
                    "url": pdf.pdfUrl,
                    "originalName": pdf.originalName,
                    "fileType": "application/pdf",
                    "userId": pdf.userId,
                    "agentName": pdf.agentName
                }
                for pdf in pdfs
            ]
            
            print(f"[Cloudinary Get] Found {len(files)} files for agent {agentName}")
            
            return {
                "success": True,
                "count": len(files),
                "userId": userId,
                "agentName": agentName,
                "files": files
            }
            
        finally:
            await db.disconnect()
            
    except Exception as e:
        print(f"[Cloudinary Get] Failed: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch files: {str(e)}"
        )


@router.delete("/file")
async def delete_file(
    publicId: Optional[str] = Query(None, description="Cloudinary public ID"),
    url: Optional[str] = Query(None, description="File URL to delete"),
    userId: Optional[str] = Query(None, description="User ID for database cleanup")
):
    """
    Delete a file from Cloudinary and optionally from database
    
    **Parameters:**
    - `publicId`: Cloudinary public ID of the file (preferred)
    - `url`: Cloudinary URL of the file (alternative to publicId)
    - `userId`: Optional user ID to remove database record
    
    **Returns:**
    - Deletion status
    
    **Note:** Provide either `publicId` or `url`
    """
    if not publicId and not url:
        raise HTTPException(
            status_code=400,
            detail="Either publicId or url must be provided"
        )
    
    print(f"[Cloudinary Delete] Starting deletion - PublicId: {publicId}, URL: {url}")
    
    try:
        # Extract public_id from URL if not provided
        if not publicId and url:
            # Extract from URL: https://res.cloudinary.com/{cloud}/raw/upload/{folder}/{publicId}.pdf
            parts = url.split("/")
            if len(parts) >= 2:
                # Get the file name with extension
                file_with_ext = parts[-1]
                # Remove extension
                publicId = file_with_ext.rsplit(".", 1)[0]
                # Add folder path if exists
                if len(parts) >= 3 and parts[-2] not in ["upload", "raw", "image", "video"]:
                    publicId = f"{parts[-2]}/{publicId}"
        
        # Determine resource type from URL
        resource_type = "raw"
        if url and "/image/upload/" in url:
            resource_type = "image"
        elif url and "/video/upload/" in url:
            resource_type = "video"
        
        # Delete from Cloudinary
        result = cloudinary.uploader.destroy(publicId, resource_type=resource_type)
        
        print(f"[Cloudinary Delete] Cloudinary response: {result}")
        
        # If URL provided and userId, delete from database
        if url and userId:
            db = Prisma()
            try:
                await db.connect()
                deleted = await db.pdf.delete_many(
                    where={
                        "userId": userId,
                        "pdfUrl": url
                    }
                )
                print(f"[Cloudinary Delete] Database records deleted: {deleted}")
            except Exception as db_error:
                print(f"[Cloudinary Delete] Database deletion failed: {str(db_error)}")
            finally:
                await db.disconnect()
        
        return {
            "success": result.get("result") == "ok",
            "message": "File deleted successfully" if result.get("result") == "ok" else "File not found or already deleted",
            "cloudinaryResult": result
        }
        
    except Exception as e:
        print(f"[Cloudinary Delete] Failed: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Deletion failed: {str(e)}"
        )
