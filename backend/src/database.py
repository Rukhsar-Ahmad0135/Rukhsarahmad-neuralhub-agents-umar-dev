"""
Database models and connection management
"""
from sqlalchemy import create_engine, Column, String
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from src.config import get_settings

settings = get_settings()

# Create SQLAlchemy engine
# Use psycopg (version 3) driver instead of psycopg2
database_url = settings.DATABASE_URL
if database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)
elif database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+psycopg://", 1)

engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create base class for models
Base = declarative_base()


class Pdf(Base):
    """PDF document model"""
    __tablename__ = "Pdf"
    
    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    pdfUrl = Column(String, nullable=False)
    originalName = Column(String, nullable=False, default="")


def get_db() -> Session:
    """Get database session dependency"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Initialize database tables"""
    Base.metadata.create_all(bind=engine)
    print("[Database] Tables created/verified")
