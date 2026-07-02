"""
Pain Diary service
"""
import uuid
from datetime import datetime
from typing import Dict
from src.database import SessionLocal, PainLog


def log_pain_entry(request: dict) -> Dict:
    """Save a new pain log entry to the database"""
    print(f"[PainDiary] Logging entry for userId: {request.get('userId')}")

    db = SessionLocal()
    try:
        entry = PainLog(
            id=str(uuid.uuid4()),
            userId=request.get("userId"),
            painScore=request.get("painScore"),
            location=request.get("location"),
            sleepImpact=request.get("sleepImpact"),
            mobilityImpact=request.get("mobilityImpact"),
            activityImpact=request.get("activityImpact"),
            notes=request.get("notes", ""),
            createdAt=datetime.utcnow()
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)

        print(f"[PainDiary] Entry saved with id: {entry.id}")
        return {
            "success": True,
            "message": "Pain log saved successfully",
            "id": entry.id
        }
    except Exception as e:
        db.rollback()
        print(f"[PainDiary] Error saving entry: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()


def get_pain_history(user_id: str) -> Dict:
    """Get all pain logs for a user"""
    print(f"[PainDiary] Getting history for userId: {user_id}")

    db = SessionLocal()
    try:
        logs = db.query(PainLog)\
            .filter(PainLog.userId == user_id)\
            .order_by(PainLog.createdAt.desc())\
            .all()

        entries = [
            {
                "id": log.id,
                "painScore": log.painScore,
                "location": log.location,
                "sleepImpact": log.sleepImpact,
                "mobilityImpact": log.mobilityImpact,
                "activityImpact": log.activityImpact,
                "notes": log.notes,
                "createdAt": log.createdAt.isoformat()
            }
            for log in logs
        ]

        print(f"[PainDiary] Found {len(entries)} entries")
        return {
            "success": True,
            "entries": entries,
            "total": len(entries)
        }
    except Exception as e:
        print(f"[PainDiary] Error getting history: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()