"""
Configuration management for the FastAPI backend
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # API Keys
    OPENAI_API_KEY: str
    GEMINI_API_KEY: str
    COHERE_API_KEY: str
    QDRANT_API_KEY: str
    QDRANT_URL: str
    GROQ_API_KEY: str

    # Pain Management agent — Qdrant (per-agent credentials)
    Pain_Management_QDRANT_URL: Optional[str] = None
    Pain_Management_QDRANT_API_KEY: Optional[str] = None

    # Cloudinary
    CLOUDINARY_CLOUD_NAME: str
    CLOUDINARY_API_KEY: str
    CLOUDINARY_API_SECRET: str
    CLOUDINARY_URL: Optional[str] = None
    
    # Database
    DATABASE_URL: str
    
    # Redis
    REDIS_URL: str
    
    # Server
    PORT: int = 5003


    
    class Config:
        env_file = ".env"
        case_sensitive = True


def get_settings() -> Settings:
    """Get application settings"""
    return Settings()


# Validate required environment variables on startup
def validate_env_vars():
    """Validate that all required environment variables are set"""
    required_vars = [
        "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET",
        "DATABASE_URL", "REDIS_URL", "QDRANT_URL", "QDRANT_API_KEY", "COHERE_API_KEY",
    ]
    
    settings = get_settings()
    print("\n========== SERVER STARTUP ==========")
    missing_env = False
    
    for key in required_vars:
        value = getattr(settings, key, None)
        if not value:
            print(f"[ENV] MISSING: {key}")
            missing_env = True
        else:
            val_str = str(value)
            preview = val_str[:4] + "..." + val_str[-4:] if len(val_str) > 8 else "****"
            print(f"[ENV] OK {key} = {preview}")
    
    if missing_env:
        print("[ENV] Missing env vars. Exiting.")
        raise RuntimeError("Missing required environment variables")
    
    print("=====================================\n")
    return settings
