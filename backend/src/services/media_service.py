"""
Media service for file uploads and storage
"""
import cloudinary
import cloudinary.uploader
from fastapi import UploadFile, HTTPException
from src.config import get_settings

settings = get_settings()

# Configure Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET
)

print("[Cloudinary] Configured")


async def upload_to_cloudinary(file: UploadFile) -> tuple[str, str]:
    """
    Upload file to Cloudinary and return (secure_url, public_id)
    
    Args:
        file: The uploaded file
        
    Returns:
        Tuple of (secure_url, public_id)
        
    Raises:
        HTTPException: If upload fails
    """
    print("[Cloudinary] Starting upload")
    print(f"[Cloudinary]   filename: {file.filename}")
    print(f"[Cloudinary]   content_type: {file.content_type}")
    
    # Validate file type
    allowed_types = ["application/pdf", "application/octet-stream"]
    if file.content_type not in allowed_types:
        print(f"[Cloudinary] Rejected — bad content type: {file.content_type}")
        raise HTTPException(
            status_code=400,
            detail=f"Only PDF files allowed. Got: {file.content_type}"
        )
    
    try:
        # Read file content
        file_content = await file.read()
        print(f"[Cloudinary] Read {len(file_content)} bytes")
        
        # Upload to Cloudinary
        result = cloudinary.uploader.upload(
            file_content,
            resource_type="raw",
            folder="rag-documents",
            use_filename=True,
            unique_filename=True
        )
        
        print("[Cloudinary] Upload complete")
        print(f"[Cloudinary]   public_id: {result['public_id']}")
        print(f"[Cloudinary]   secure_url: {result['secure_url']}")
        print(f"[Cloudinary]   bytes: {result['bytes']}")
        
        return result["secure_url"], result["public_id"]
        
    except Exception as e:
        print(f"[Cloudinary] Upload failed: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Cloudinary upload failed: {str(e)}"
        )
