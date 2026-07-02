from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import uuid
from src.database import Reminder, Medication

class ReminderRepository:
    def __init__(self, db: Session):
        self.db = db

    async def get_pending_reminders(self, user_id: str) -> List[dict]:
        now = datetime.utcnow()
        results = self.db.query(Reminder, Medication.medicationName).join(
            Medication, Reminder.medicationId == Medication.id
        ).filter(
            Reminder.userId == user_id,
            Reminder.sent == False,
            Reminder.scheduledTime <= now
        ).all()
        
        return [
            {"id": r.Reminder.id, "medication_name": r.medicationName, "scheduled_time": r.Reminder.scheduledTime}
            for r in results
        ]

    async def get_upcoming_reminders(self, user_id: str) -> List[dict]:
        now = datetime.utcnow()
        tomorrow = now + timedelta(hours=24)
        results = self.db.query(Reminder, Medication.medicationName).join(
            Medication, Reminder.medicationId == Medication.id
        ).filter(
            Reminder.userId == user_id,
            Reminder.scheduledTime > now,
            Reminder.scheduledTime <= tomorrow
        ).all()
        
        return [
            {"id": r.Reminder.id, "medication_name": r.medicationName, "scheduled_time": r.Reminder.scheduledTime}
            for r in results
        ]

    async def get_user_reminders(self, user_id: str) -> List[Reminder]:
        return self.db.query(Reminder).filter(Reminder.userId == user_id).all()

    async def create(self, user_id: str, medication_id: str, scheduled_time: datetime) -> Reminder:
        db_reminder = Reminder(
            id=str(uuid.uuid4()),
            userId=user_id,
            medicationId=medication_id,
            scheduledTime=scheduled_time,
            sent=False,
            createdAt=datetime.utcnow()
        )
        self.db.add(db_reminder)
        self.db.commit()
        self.db.refresh(db_reminder)
        return db_reminder

    async def mark_as_sent(self, reminder_id: str):
        reminder = self.db.query(Reminder).filter(Reminder.id == reminder_id).first()
        if reminder:
            reminder.sent = True
            self.db.commit()
        return reminder
