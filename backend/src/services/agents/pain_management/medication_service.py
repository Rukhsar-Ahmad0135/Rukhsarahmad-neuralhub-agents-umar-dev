"""
Medication Log service — with AI-powered smart dosing reminders
and overdose/overuse detection
"""
import uuid
import re
from datetime import datetime, timedelta
from typing import List, Dict
from cohere import ClientV2 as CohereClient
from src.database import MedicationLog, Reminder, EscalationQueue
from src.config import get_settings

settings = get_settings()


def calculate_next_dose_time(take_time: datetime, med_name: str, dosage_str: str) -> datetime:
    """Uses Cohere LLM to determine the clinically appropriate next dose time."""
    try:
        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)

        prompt = f"""You are a clinical dosing assistant. 
A patient just took: Medication: "{med_name}", Dosage/Notes: "{dosage_str}".

Task: Determine the number of MINUTES until their next safe dose.
- If the dosage explicitly states a frequency (e.g., "every 6 hours" -> 360).
- If the dosage explicitly states minutes for testing (e.g., "1 minute" -> 1).
- If no frequency is provided, use standard medical knowledge for "{med_name}" to determine the safe frequency in minutes (e.g., Ibuprofen = 360 to 480 minutes).

Return ONLY a single integer representing the minutes. Do not include any words or explanations."""

        response = cohere_client.chat(
            model="command-r-plus-08-2024",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1
        )

        answer = response.message.content[0].text.strip()
        minutes_match = re.search(r'\d+', answer)

        if minutes_match:
            minutes = int(minutes_match.group())
            print(f"[SmartDosing] Cohere determined next dose in {minutes} minutes for {med_name}.")
            return take_time + timedelta(minutes=minutes)

    except Exception as e:
        print(f"[SmartDosing] LLM Error: {e}")

    print("[SmartDosing] Fallback to 24 hours.")
    return take_time + timedelta(hours=24)


def check_overuse_count(user_id: str, med_name: str, db) -> bool:
    """
    Simple count check: has this medication been logged more than 4 times
    in the last 24 hours? This is a fast, deterministic safety net.
    """
    cutoff = datetime.utcnow() - timedelta(hours=24)
    count = db.query(MedicationLog)\
              .filter(
                  MedicationLog.userId == user_id,
                  MedicationLog.medicationName.ilike(med_name),
                  MedicationLog.timeTaken >= cutoff
              )\
              .count()
    print(f"[OveruseCheck] '{med_name}' logged {count} times in last 24h for userId: {user_id}")
    return count >= 4


def check_overuse_ai(med_name: str, dosage: str, recent_count: int) -> Dict:
    """
    AI safety check: asks Cohere whether this pattern of use looks unsafe
    based on clinical knowledge of the medication.
    """
    try:
        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)

        prompt = f"""You are a clinical safety reviewer. A patient has logged taking
the medication "{med_name}" (dosage/notes: "{dosage}") {recent_count} times in the last 24 hours.

Task: Based on standard medical knowledge of safe dosing limits for "{med_name}",
determine if this frequency of use is UNSAFE or could indicate overuse/dependency risk.

Respond with EXACTLY one word: "UNSAFE" or "SAFE". Do not add any explanation."""

        response = cohere_client.chat(
            model="command-r-plus-08-2024",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1
        )

        answer = response.message.content[0].text.strip().upper()
        is_unsafe = "UNSAFE" in answer
        print(f"[OveruseAI] Cohere verdict for '{med_name}': {answer}")
        return {"unsafe": is_unsafe, "verdict": answer}

    except Exception as e:
        print(f"[OveruseAI] LLM Error: {e}")
        return {"unsafe": False, "verdict": "ERROR"}


def flag_overuse_escalation(user_id: str, med_name: str, dosage: str, count: int, db):
    """Creates an escalation entry for the doctor's queue when overuse is detected."""
    try:
        escalation = EscalationQueue(
            id=str(uuid.uuid4()),
            userId=user_id,
            triggerReason=f"Medication Overuse: {med_name}",
            patientMessage=f"Patient logged '{med_name}' ({dosage}) {count} times in the last 24 hours. AI safety check flagged this as a potential overuse/dependency risk.",
            status="pending"
        )
        db.add(escalation)
        print(f"[OveruseCheck] 🚨 Escalation created for userId: {user_id}, medication: {med_name}")
    except Exception as e:
        print(f"[OveruseCheck] ❌ Escalation Error: {e}")


def log_medication_entry(request: dict, db) -> Dict:
    print(f"[MedicationService] Logging for userId: {request.get('userId')}")
    try:
        take_time = request.get("timeTaken") or datetime.utcnow()
        if isinstance(take_time, str):
            take_time = datetime.fromisoformat(take_time)

        user_id = request.get("userId")
        med_name = request.get("medicationName")
        dosage = request.get("dosage")

        new_log = MedicationLog(
            id=str(uuid.uuid4()),
            userId=user_id,
            medicationName=med_name,
            dosage=dosage,
            timeTaken=take_time,
            notes=request.get("notes")
        )
        db.add(new_log)

        # ── AI-powered smart reminder scheduling ──────────────────────
        next_time = calculate_next_dose_time(take_time, med_name, dosage)
        new_reminder = Reminder(
            id=str(uuid.uuid4()),
            userId=user_id,
            medicationId=med_name,
            scheduledTime=next_time,
            sent=False
        )
        db.add(new_reminder)
        print(f"[MedicationService] Smart reminder set for {next_time.strftime('%Y-%m-%d %H:%M:%S')} UTC")

        # ── Overuse / Overdose Detection ───────────────────────────────
        overuse_warning = None
        recent_count = db.query(MedicationLog)\
                          .filter(
                              MedicationLog.userId == user_id,
                              MedicationLog.medicationName.ilike(med_name),
                              MedicationLog.timeTaken >= datetime.utcnow() - timedelta(hours=24)
                          )\
                          .count() + 1  # +1 to include the entry being logged right now

        is_frequent = recent_count >= 4

        if is_frequent:
            print(f"[OveruseCheck] Frequency threshold hit ({recent_count}x in 24h) — running AI safety check...")
            ai_result = check_overuse_ai(med_name, dosage, recent_count)

            if ai_result["unsafe"]:
                flag_overuse_escalation(user_id, med_name, dosage, recent_count, db)
                overuse_warning = {
                    "detected": True,
                    "message": f"You've taken {med_name} {recent_count} times in the last 24 hours. This may exceed safe limits. We've notified your care team — please consult a doctor before taking more.",
                    "count": recent_count
                }
            else:
                # Frequent but AI says still within safe range — soft warning only, no escalation
                overuse_warning = {
                    "detected": True,
                    "message": f"You've taken {med_name} {recent_count} times in the last 24 hours. Please monitor your usage and consult a doctor if pain persists.",
                    "count": recent_count
                }

        db.commit()
        db.refresh(new_log)

        print(f"[MedicationService] Saved with id: {new_log.id}")
        return {
            "id": new_log.id,
            "userId": new_log.userId,
            "medicationName": new_log.medicationName,
            "dosage": new_log.dosage,
            "timeTaken": new_log.timeTaken,
            "notes": new_log.notes,
            "overuseWarning": overuse_warning
        }
    except Exception as e:
        db.rollback()
        print(f"[MedicationService] Error: {str(e)}")
        raise Exception(str(e))


def get_notifications(user_id: str, db) -> List:
    print(f"[MedicationService] Getting notifications for userId: {user_id}")
    time_window = datetime.utcnow() - timedelta(minutes=5)
    notifications = db.query(Reminder)\
        .filter(
            Reminder.userId == user_id,
            Reminder.sent == True,
            Reminder.scheduledTime >= time_window
        )\
        .order_by(Reminder.scheduledTime.desc())\
        .all()
    return [
        {
            "id": r.id,
            "medicationId": r.medicationId,
            "scheduledTime": r.scheduledTime
        }
        for r in notifications
    ]


def get_medication_logs(user_id: str, db) -> List:
    print(f"[MedicationService] Getting logs for userId: {user_id}")
    logs = db.query(MedicationLog)\
             .filter(MedicationLog.userId == user_id)\
             .order_by(MedicationLog.timeTaken.desc())\
             .all()
    return [
        {
            "id": log.id,
            "userId": log.userId,
            "medicationName": log.medicationName,
            "dosage": log.dosage,
            "timeTaken": log.timeTaken,
            "notes": log.notes
        }
        for log in logs
    ]