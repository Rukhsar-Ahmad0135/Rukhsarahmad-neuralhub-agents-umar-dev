"""
Database models and connection management
"""
from datetime import datetime
from sqlalchemy import create_engine, Column, String, Integer, Boolean, DateTime, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship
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


class Medication(Base):
    """Medication model"""
    __tablename__ = "Medication"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    medicationName = Column(String, nullable=False)
    dosage = Column(String, nullable=False)
    frequencyPerDay = Column(Integer, nullable=False)
    isActive = Column(Boolean, default=True)
    createdAt = Column(DateTime, default=datetime.utcnow)

    initialQuantity = Column(Integer, default=30)
    remainingQuantity = Column(Integer, default=30)
    lowStockThreshold = Column(Integer, default=5)

    schedules = relationship("MedicationSchedule", back_populates="medication", cascade="all, delete-orphan")


class MedicationSchedule(Base):
    """Medication schedule model"""
    __tablename__ = "MedicationSchedule"

    id = Column(String, primary_key=True, index=True)
    medicationId = Column(String, ForeignKey("Medication.id"), nullable=False)
    timeOfDay = Column(String, nullable=False)
    dosage = Column(String, nullable=False)
    isActive = Column(Boolean, default=True)

    medication = relationship("Medication", back_populates="schedules")


class DoseLog(Base):
    """Dose log model"""
    __tablename__ = "DoseLog"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    medicationId = Column(String, nullable=False)
    status = Column(String, nullable=False)  # 'taken', 'missed', etc.
    scheduledTime = Column(DateTime, nullable=False)
    takenAt = Column(DateTime, nullable=True)
    createdAt = Column(DateTime, default=datetime.utcnow)


class Reminder(Base):
    """Medication reminder model"""
    __tablename__ = "Reminder"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    medicationId = Column(String, nullable=False)
    scheduledTime = Column(DateTime, nullable=False)
    sent = Column(Boolean, default=False)
    createdAt = Column(DateTime, default=datetime.utcnow)


class SideEffectReport(Base):
    """Side effect report model"""
    __tablename__ = "SideEffectReport"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    medicationId = Column(String, nullable=True)
    symptomDescription = Column(String, nullable=False)
    severity = Column(String, nullable=False)
    createdAt = Column(DateTime, default=datetime.utcnow)


class PainLog(Base):
    """Pain diary log model"""
    __tablename__ = "PainLog"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    painScore = Column(Integer, nullable=False)
    location = Column(String, nullable=False)
    sleepImpact = Column(String, nullable=False)
    mobilityImpact = Column(String, nullable=False)
    activityImpact = Column(String, nullable=False)
    notes = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.utcnow)


class TreatmentLog(Base):
    """Treatment log model"""
    __tablename__ = "TreatmentLog"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    interventionType = Column(String, nullable=False)
    medicineName = Column(String, nullable=True)
    frequency = Column(String, nullable=False)
    painBefore = Column(Integer, nullable=False)
    painAfter = Column(Integer, nullable=True)
    wentAwayOnOwn = Column(Boolean, nullable=True)
    painRecurred = Column(Boolean, nullable=True)
    doctorConsulted = Column(Boolean, nullable=True)
    efficacyScore = Column(Integer, nullable=True)
    notes = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.utcnow)


class MedicationLog(Base):
    """Medication log model"""
    __tablename__ = "MedicationLog"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    medicationName = Column(String, nullable=False)
    dosage = Column(String, nullable=False)
    timeTaken = Column(DateTime, nullable=False)
    notes = Column(String, nullable=True)


class ClinicalSummary(Base):
    """Clinical summary model"""
    __tablename__ = "ClinicalSummary"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    doctorConsulted = Column(Boolean, nullable=True)
    testsRun = Column(String, nullable=True)
    diagnosisType = Column(String, nullable=True)
    diagnosisDetails = Column(String, nullable=True)
    treatmentPlan = Column(String, nullable=True)
    prescribedMeds = Column(String, nullable=True)
    instructions = Column(String, nullable=True)
    followUpDate = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.utcnow)


class EscalationQueue(Base):
    """Escalation queue model"""
    __tablename__ = "EscalationQueue"

    id = Column(String, primary_key=True, index=True)
    userId = Column(String, nullable=False, index=True)
    triggerReason = Column(String, nullable=False)
    patientMessage = Column(String, nullable=False)
    status = Column(String, nullable=True, default="pending")
    createdAt = Column(DateTime, default=datetime.utcnow)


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
