"""
Treatment & Intervention Tracking service
"""
import uuid
from datetime import datetime
from typing import Dict
from src.database import SessionLocal, TreatmentLog


def log_treatment_entry(request: dict) -> Dict:
    """Save a new treatment log entry"""
    print(f"[Treatment] Logging entry for userId: {request.get('userId')}")

    db = SessionLocal()
    try:
        entry = TreatmentLog(
            id=str(uuid.uuid4()),
            userId=request.get("userId"),
            interventionType=request.get("interventionType"),
            medicineName=request.get("medicineName", ""),
            frequency=request.get("frequency"),
            painBefore=request.get("painBefore"),
            painAfter=request.get("painAfter"),
            wentAwayOnOwn=request.get("wentAwayOnOwn", False),
            painRecurred=request.get("painRecurred", False),
            doctorConsulted=request.get("doctorConsulted", False),
            efficacyScore=request.get("efficacyScore"),
            notes=request.get("notes", ""),
            createdAt=datetime.utcnow()
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)

        print(f"[Treatment] Entry saved with id: {entry.id}")
        return {
            "success": True,
            "message": "Treatment log saved successfully",
            "id": entry.id
        }
    except Exception as e:
        db.rollback()
        print(f"[Treatment] Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()


def get_treatment_history(user_id: str) -> Dict:
    """Get all treatment logs for a user"""
    print(f"[Treatment] Getting history for userId: {user_id}")

    db = SessionLocal()
    try:
        logs = db.query(TreatmentLog)\
            .filter(TreatmentLog.userId == user_id)\
            .order_by(TreatmentLog.createdAt.desc())\
            .all()

        entries = [
            {
                "id": log.id,
                "interventionType": log.interventionType,
                "medicineName": log.medicineName,
                "frequency": log.frequency,
                "painBefore": log.painBefore,
                "painAfter": log.painAfter,
                "wentAwayOnOwn": log.wentAwayOnOwn,
                "painRecurred": log.painRecurred,
                "doctorConsulted": log.doctorConsulted,
                "efficacyScore": log.efficacyScore,
                "notes": log.notes,
                "createdAt": log.createdAt.isoformat()
            }
            for log in logs
        ]

        print(f"[Treatment] Found {len(entries)} entries")
        return {
            "success": True,
            "entries": entries,
            "total": len(entries)
        }
    except Exception as e:
        print(f"[Treatment] Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()