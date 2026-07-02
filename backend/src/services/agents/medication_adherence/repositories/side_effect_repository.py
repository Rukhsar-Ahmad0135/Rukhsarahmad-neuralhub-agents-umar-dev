from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import uuid
from src.database import SideEffectReport

class SideEffectRepository:
    def __init__(self, db: Session):
        self.db = db

    async def get_reports_by_user(self, user_id: str) -> List[SideEffectReport]:
        return self.db.query(SideEffectReport).filter(SideEffectReport.userId == user_id).all()

    async def create(self, data: dict) -> SideEffectReport:
        db_report = SideEffectReport(
            id=str(uuid.uuid4()),
            userId=str(data.get("user_id")),
            medicationId=str(data.get("medication_id")) if data.get("medication_id") else None,
            symptomDescription=data.get("symptom_description"),
            severity=data.get("severity"),
            createdAt=data.get("created_at") if data.get("created_at") else datetime.utcnow()
        )
      
        self.db.add(db_report)
        self.db.commit()
        self.db.refresh(db_report)
        return db_report
