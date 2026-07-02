from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import uuid
from src.database import DoseLog, Medication

class DoseLogRepository:
    def __init__(self, db: Session):
        self.db = db

    async def get_user_logs(self, user_id: str) -> List[DoseLog]:
        return self.db.query(DoseLog).filter(
            DoseLog.userId == user_id  
        ).all()

    async def create(self, log_data: dict) -> DoseLog:
        db_log = DoseLog(
            id=str(uuid.uuid4()),
            userId=str(log_data.get("user_id")),
            medicationId=str(log_data.get("medication_id")),
            status=log_data.get("status"),
            scheduledTime=log_data.get("scheduled_time"),
            takenAt=log_data.get("taken_at"),
            createdAt=datetime.utcnow()
        )
        self.db.add(db_log)
        
        # If dose is taken, reduce remaining inventory
        if log_data.get("status") == "taken":
            med = self.db.query(Medication).filter(Medication.id == log_data.get("medication_id")).first()
            if med and med.remainingQuantity > 0:
                med.remainingQuantity -= 1
                
        self.db.commit()
        self.db.refresh(db_log)
        return db_log
