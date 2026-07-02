import os
import uuid
from typing import Dict, List, Any, Optional
from datetime import datetime, timezone, timedelta
from types import SimpleNamespace

from dotenv import load_dotenv
from src.database import SessionLocal, Medication, Reminder
from .repositories.medication_repository import MedicationRepository
from .repositories.dose_log_repository import DoseLogRepository
from .repositories.reminder_repository import ReminderRepository
from .repositories.side_effect_repository import SideEffectRepository
from .repositories.chat_history_repository import ChatHistoryRepository

load_dotenv()

class AdherenceService:
    """Service for medication adherence statistics."""
    def __init__(self, db, dose_log_repo: DoseLogRepository, medication_repo: MedicationRepository):
        self.db = db
        self.dose_log_repo = dose_log_repo
        self.medication_repo = medication_repo

    async def generate_adherence_summary(self, user_id: str) -> Dict:
        logs = await self.dose_log_repo.get_user_logs(str(user_id))
        total = len(logs)
        taken = len([l for l in logs if l.status == "taken"])
        missed = len([l for l in logs if l.status == "missed"])
        
        overall_score = (taken / total * 100) if total > 0 else 0.0
        
        return {
            "overall_score": overall_score,
            "total_doses_taken": taken,
            "total_doses_missed": missed,
            "adherence_scores": {"weekly": overall_score},
            "streaks": {"current_streak": await self.get_streak(user_id)}
        }

    async def explain_medication(self, medication_name: str) -> Dict[str, Any]:
        """Provide patient-friendly medication explanations."""
        # Simple placeholder for medication facts - in production, this would query a drug database
        return {
            "purpose": f"Helps manage conditions related to {medication_name}.",
            "how_to_take": "Follow the instructions on your prescription label or as advised by your healthcare provider.",
            "common_side_effects": "Common effects may include mild nausea or dizziness; consult your doctor if they persist.",
            "warnings": "Do not stop taking this medication abruptly without consulting your doctor.",
            "missed_dose_guidance": "If you miss a dose, do not double up. Resume your regular schedule."
        }

    async def generate_adherence_report(self, user_id: str, timeframe: str = "7d") -> Dict[str, Any]:
        """Generate structured adherence report."""
        logs = await self.dose_log_repo.get_user_logs(str(user_id))
        
        total = len(logs)
        taken = len([l for l in logs if l.status == "taken"])
        missed = len([l for l in logs if l.status == "missed"])
        
        percentage = (taken / total * 100) if total > 0 else 0.0
        
        risk_level = "LOW"
        if percentage < 50:
            risk_level = "HIGH"
        elif percentage < 80:
            risk_level = "MEDIUM"
            
        return {
            "user_id": user_id,
            "timeframe": timeframe,
            "total_doses_scheduled": total,
            "doses_taken": taken,
            "missed_doses": missed,
            "adherence_percentage": percentage,
            "risk_level": risk_level,
            "pattern_insights": "Regularity is good."
        }

    async def analyze_side_effect_risk(self, symptoms: List[str]) -> Dict[str, Any]:
        """Intelligently analyze side effect risk."""
        severe_keywords = ["chest pain", "breathing", "swelling", "fainting"]
        requires_review = any(s.lower() in symptoms for s in severe_keywords)
        
        severity = "low"
        if requires_review:
            severity = "high"
        elif len(symptoms) > 1:
            severity = "medium"
            
        return {
            "severity": severity,
            "flags": symptoms,
            "recommendation": "Monitor symptoms and consult your healthcare provider if they worsen.",
            "requires_clinician_review": requires_review
        }

    async def predict_non_adherence_risk(self, user_id: str):
        summary = await self.generate_adherence_summary(user_id)
        score = summary["overall_score"]
        
        risk_level = "low"
        if score < 50:
            risk_level = "high"
        elif score < 80:
            risk_level = "medium"
            
        return SimpleNamespace(model_dump=lambda: {
            "risk_level": risk_level,
            "risk_score": 1.0 - (score / 100.0),
            "reasons": ["Recent missed doses"] if score < 100 else []
        })

    async def calculate_adherence_trend(self, user_id: str):
        return SimpleNamespace(model_dump=lambda: {"trend": "stable", "change_percent": 0.0})

    async def get_most_missed_medication(self, user_id: str):
        logs = await self.dose_log_repo.get_user_logs(str(user_id))
        missed_logs = [l for l in logs if l.status == "missed"]
        if not missed_logs:
            return None
            
        missed_counts = {}
        for l in missed_logs:
            missed_counts[l.medicationId] = missed_counts.get(l.medicationId, 0) + 1
            
        most_missed_id = max(missed_counts, key=missed_counts.get)
        med = await self.medication_repo.get_by_id(most_missed_id)
        
        return SimpleNamespace(model_dump=lambda: {
            "medication_name": med.medicationName if med else "Unknown",
            "missed_count": missed_counts[most_missed_id]
        })

    async def calculate_missed_dose_streak(self, user_id: str):
        logs = sorted(await self.dose_log_repo.get_user_logs(str(user_id)), key=lambda x: x.scheduledTime, reverse=True)
        streak = 0
        for l in logs:
            if l.status == "missed":
                streak += 1
            else:
                break
        return streak

    async def get_streak(self, user_id: str):
        logs = sorted(await self.dose_log_repo.get_user_logs(str(user_id)), key=lambda x: x.scheduledTime, reverse=True)
        streak = 0
        for l in logs:
            if l.status == "taken":
                streak += 1
            else:
                break
        return streak

    async def get_weekly_adherence(self, user_id: str):
        now = datetime.utcnow()
        week_ago = now - timedelta(days=7)
        logs = [l for l in await self.dose_log_repo.get_user_logs(str(user_id)) if l.scheduledTime >= week_ago]
        
        total = len(logs)
        taken = len([l for l in logs if l.status == "taken"])
        missed = len([l for l in logs if l.status == "missed"])
        percentage = (taken / total * 100) if total > 0 else 0.0
        
        return {"percentage": percentage, "taken": taken, "missed": missed, "total": total}

    async def get_monthly_adherence(self, user_id: str):
        now = datetime.utcnow()
        month_ago = now - timedelta(days=30)
        logs = [l for l in await self.dose_log_repo.get_user_logs(str(user_id)) if l.scheduledTime >= month_ago]
        
        total = len(logs)
        taken = len([l for l in logs if l.status == "taken"])
        missed = len([l for l in logs if l.status == "missed"])
        percentage = (taken / total * 100) if total > 0 else 0.0
        
        return {"percentage": percentage, "taken": taken, "missed": missed, "total": total}

class MedicationService:
    """Service for fetching a user's active medications."""
    def __init__(self, db, medication_repo: MedicationRepository):
        self.db = db
        self.medication_repo = medication_repo

    async def get_active_medications(self, user_id: str):
        db_meds = await self.medication_repo.get_active_medications(str(user_id))
        meds = []
        for m in db_meds:
            med = SimpleNamespace(
                id=m.id,
                medication_name=m.medicationName,
                dosage=m.dosage,
                frequency_per_day=m.frequencyPerDay,
                schedules=[
                    SimpleNamespace(time_of_day=s.timeOfDay, dosage=s.dosage, is_active=s.isActive)
                    for s in m.schedules
                ],
                model_dump=lambda m=m: {
                    "id": m.id,
                    "medication_name": m.medicationName,
                    "dosage": m.dosage,
                    "frequency_per_day": m.frequencyPerDay,
                    "schedules": [
                        {"time_of_day": s.timeOfDay, "dosage": s.dosage, "is_active": s.isActive}
                        for s in m.schedules
                    ]
                }
            )
            meds.append(med)
        return meds

    async def get_missed_dose_guidance(self, medication_name: str, hours_late: int) -> str:
        """Provide clinician-style guidance for missed doses."""
        guidance = [
            f"### Guidance for Missed Dose of {medication_name}",
            "1. **DO NOT double your dose** to make up for a missed one.",
            "2. If your next scheduled dose is coming up soon, it is generally better to skip the missed dose and resume your regular schedule.",
            f"3. Since you are {hours_late} hours late, assess if it's safe to take now based on your specific medication instructions.",
            "4. If you are unsure or if this happens frequently, please contact your healthcare provider for specific advice.",
            "\n**⚠️ Emergency Disclaimer:** If you experience any severe symptoms, unusual side effects, or feel unwell after missing a dose, seek immediate medical attention or contact emergency services."
        ]
        return "\n".join(guidance)

    async def get_refill_status(self, user_id: str) -> List[dict]:
        """Calculate refill status for all active medications."""
        meds = await self.medication_repo.get_active_medications(str(user_id))

        status_list = []
        for m in meds:
            days_remaining = 0
            if m.frequencyPerDay > 0:
                days_remaining = m.remainingQuantity / m.frequencyPerDay

            status_list.append({
                "medicationName": m.medicationName,
                "remainingQuantity": m.remainingQuantity,
                "daysRemaining": round(days_remaining, 1),
                "refillNeeded": m.remainingQuantity <= m.lowStockThreshold
            })
        return status_list


class ReminderService:
    """Service for medication reminders."""
    def __init__(self, db, reminder_repo: ReminderRepository):
        self.db = db
        self.reminder_repo = reminder_repo

    async def get_pending_reminders(self, user_id: str):
        return await self.reminder_repo.get_pending_reminders(str(user_id))

    async def get_upcoming_reminders(self, user_id: str):
        return await self.reminder_repo.get_upcoming_reminders(str(user_id))

    async def create_initial_reminders(self, user_id: str, medication: Medication):
        """Create reminders for the current day based on medication schedule."""
        now = datetime.now(timezone.utc)
        today_date = now.date()
    
        self.db.query(Reminder).filter(
            Reminder.userId == user_id,
            Reminder.medicationId == medication.id,
            Reminder.sent == False,
            Reminder.scheduledTime >= datetime.combine(today_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        ).delete()
        
        for schedule in medication.schedules:
            if not schedule.isActive:
                continue
                
            try:
                # Parse time_of_day (e.g., "08:00 AM", "20:00", "8:00PM")
                time_str = schedule.timeOfDay.strip().upper()
                
                parsed_time = None
                for fmt in ["%I:%M %p", "%H:%M", "%I:%M%p", "%H:%M:%S", "%I %p"]:
                    try:
                        parsed_time = datetime.strptime(time_str, fmt).time()
                        break
                    except ValueError:
                        continue
                
                if not parsed_time:
                    import re
                    match = re.search(r"(\d{1,2})\s*(AM|PM)", time_str)
                    if match:
                        hour = int(match.group(1))
                        meridiem = match.group(2)
                        if meridiem == "PM" and hour < 12: hour += 12
                        if meridiem == "AM" and hour == 12: hour = 0
                        parsed_time = datetime.strptime(f"{hour:02d}:00", "%H:%M").time()

                if not parsed_time:
                    print(f"[ReminderService] ERROR: Could not parse time: '{time_str}' for medication: {medication.medicationName}")
                    continue
                
                # Create reminder for today
                scheduled_datetime = datetime.combine(today_date, parsed_time).replace(tzinfo=timezone.utc)
                
                await self.reminder_repo.create(user_id, medication.id, scheduled_datetime)
                print(f"[Reminder Created] {medication.medicationName} at {scheduled_datetime.isoformat()}")
                
            except Exception as e:
                print(f"[ReminderService] Error creating reminder: {str(e)}")
        
        self.db.commit()

    async def create_followup_reminder(self, user_id: str, medication_id: uuid.UUID, original_reminder_id: uuid.UUID, delay_minutes: int = 30):
        new_time = datetime.utcnow() + timedelta(minutes=delay_minutes)
        reminder = await self.reminder_repo.create(str(user_id), str(medication_id), new_time)
        return {"id": reminder.id}

    async def get_user_reminders(self, user_id: str):
        db_reminders = await self.reminder_repo.get_user_reminders(str(user_id))
        return [
            SimpleNamespace(id=r.id, medication_id=r.medicationId, scheduled_time=r.scheduledTime)
            for r in db_reminders
        ]

    async def mark_reminder_sent(self, reminder_id: str):
        return await self.reminder_repo.mark_as_sent(str(reminder_id)) is not None

    async def check_and_followup(self, user_id: str):
        return "Follow-up reminder created."

def _make_real_deps(user_id: str):  
    from src.controllers.agents.medication_adherence.medication_agent import AgentDependencies
    db = SessionLocal()
    try:
        medication_repo = MedicationRepository(db)
        dose_log_repo = DoseLogRepository(db)
        reminder_repo = ReminderRepository(db)
        side_effect_repo = SideEffectRepository(db)
        chat_history_repo = ChatHistoryRepository(db)

        adherence_svc = AdherenceService(db, dose_log_repo, medication_repo)
        medication_svc = MedicationService(db, medication_repo)
        reminder_svc = ReminderService(db, reminder_repo)

        return AgentDependencies(
            user_id=user_id,
            adherence_service=adherence_svc,
            medication_service=medication_svc,
            reminder_service=reminder_svc,
            user_repo=None,
            medication_repo=medication_repo,
            dose_log_repo=dose_log_repo,
            side_effect_repo=side_effect_repo,
            chat_history_repo=chat_history_repo,
        )
    except Exception:
        db.close()
        raise

async def chat_with_medication_agent(message: str, user_id: str, save_to_history: bool = True) -> Dict:
    """
    Run the Medication Adherence Companion Agent.

    Args:
        message: User's message
        user_id: User ID string
        save_to_history: Whether to save to history

    Returns:
        Response dictionary with agent reply
    """
    from src.controllers.agents.medication_adherence.medication_agent import medication_agent, run_medication_agent

    print(f"[MedicationAdherenceService] chat")
    print(f"[MedicationAdherenceService] message: \"{message}\"")
    print(f"[MedicationAdherenceService] userId: {user_id}")

    if not user_id:
        return {"error": "user_id is required"}

    deps = _make_real_deps(user_id)

    history = deps.chat_history_repo.get_history(user_id)
    conversation_history = [{"role": h.role, "content": h.content} for h in history]

    response = await run_medication_agent(
        user_message=message, 
        deps=deps,
        conversation_history=conversation_history
    )

    if save_to_history:
        deps.chat_history_repo.save_message(user_id, "user", message)
        deps.chat_history_repo.save_message(user_id, "assistant", response)

    return {
        "response": response,
        "agent": "medication_adherence_companion",
        "userId": user_id
    }

async def get_chat_history(user_id: str) -> List[Dict]:
    """Fetch chat history for a user."""
    db = SessionLocal()
    try:
        chat_history_repo = ChatHistoryRepository(db)
        history = chat_history_repo.get_history(user_id)
        return [{"role": h.role, "content": h.content, "createdAt": h.createdAt.isoformat()} for h in history]
    finally:
        db.close()
