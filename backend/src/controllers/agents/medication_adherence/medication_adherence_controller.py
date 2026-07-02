"""
Medication Adherence Companion Agent controller
"""
from fastapi import HTTPException
from typing import Dict

from src.services.agents import medication_adherence_service
import traceback

from datetime import datetime, timezone
from src.database import SessionLocal, Reminder, Medication, DoseLog


async def handle_chat(message: str, user_id: str, save_to_history: bool = True) -> Dict:
    """
    Handle chat request with Medication Adherence Companion Agent.

    Args:
        message: User's message
        user_id: User ID
        save_to_history: Whether to save to history

    Returns:
        Chat response dictionary
    """
    print(f"[MedicationAdherenceController] chat")
    print(f"[MedicationAdherenceController] message: \"{message}\"")
    print(f"[MedicationAdherenceController] userId: {user_id}")

    try:
        response = await medication_adherence_service.chat_with_medication_agent(
            message,
            user_id,
            save_to_history
        )
        return response

    except Exception as e:
        print("\n========== FULL ERROR ==========")
        traceback.print_exc()
        print("================================\n")

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

async def handle_get_history(user_id: str):
    """Get chat history for a user."""
    try:
        return await medication_adherence_service.get_chat_history(user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def handle_add_medication(request) -> Dict:
    try:
        from src.database import SessionLocal
        from src.services.agents.medication_adherence.repositories.medication_repository import MedicationRepository
        db = SessionLocal()
        repo = MedicationRepository(db)
        med = await repo.create_medication(
            user_id=request.userId,
            medication_name=request.medicationName,
            dosage=request.dosage,
            frequency_per_day=request.frequencyPerDay,
            schedule_times=request.scheduleTimes
        )
        db.close()
        return {"success": True, "medication": {"id": med.id, "name": med.medicationName, "dosage": med.dosage}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def handle_delete_medication(request) -> Dict:
    try:
        from src.database import SessionLocal
        from src.services.agents.medication_adherence.repositories.medication_repository import MedicationRepository
        db = SessionLocal()
        repo = MedicationRepository(db)
        success = await repo.delete_medication(request.medicationId, request.userId)
        db.close()
        return {"success": success}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def handle_get_medications(user_id: str) -> Dict:
    try:
        from src.database import SessionLocal
        from src.services.agents.medication_adherence.repositories.medication_repository import MedicationRepository
        db = SessionLocal()
        repo = MedicationRepository(db)
        meds = await repo.get_active_medications(user_id)
        db.close()
        return [{"id": m.id, "name": m.medicationName, "dosage": m.dosage, "frequencyPerDay": m.frequencyPerDay, "schedules": [{"timeOfDay": s.timeOfDay, "dosage": s.dosage} for s in m.schedules]} for m in meds]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def handle_get_low_stock(user_id: str) -> Dict:
    try:
        from src.database import SessionLocal
        from src.services.agents.medication_adherence.repositories.medication_repository import MedicationRepository
        db = SessionLocal()
        repo = MedicationRepository(db)
        meds = await repo.get_low_stock_medications(user_id)
        db.close()
        return [{"medicationName": m.medicationName, "remainingQuantity": m.remainingQuantity} for m in meds]
    except Exception as e:
        print("\n========== LOW STOCK ERROR ==========")
        traceback.print_exc()
        print("======================================\n")
        raise HTTPException(status_code=500, detail=str(e))


async def handle_get_refill_status(user_id: str) -> Dict:
    try:
        from src.database import SessionLocal
        from src.services.agents.medication_adherence.medication_adherence_service import MedicationService
        from src.services.agents.medication_adherence.repositories.medication_repository import MedicationRepository
        db = SessionLocal()
        service = MedicationService(db, MedicationRepository(db))
        result = await service.get_refill_status(user_id)
        db.close()
        return result
    except Exception as e:
        print("\n========== REFILL STATUS ERROR ==========")
        traceback.print_exc()
        print("===========================================\n")
        raise HTTPException(status_code=500, detail=str(e))

async def handle_test_tool(tool_name: str, params: Dict, user_id: str) -> Dict:
    try:
        from src.database import SessionLocal
        from src.services.agents.medication_adherence.medication_adherence_service import AdherenceService, MedicationService
        from src.services.agents.medication_adherence.repositories.dose_log_repository import DoseLogRepository
        from src.services.agents.medication_adherence.repositories.medication_repository import MedicationRepository
        
        db = SessionLocal()
        
        if tool_name == "explain_medication":
            service = AdherenceService(db, DoseLogRepository(db), MedicationRepository(db))
            return await service.explain_medication(params.get("medication_name"))
            
        elif tool_name == "generate_adherence_report":
            service = AdherenceService(db, DoseLogRepository(db), MedicationRepository(db))
            return await service.generate_adherence_report(user_id, params.get("timeframe", "7d"))
            
        elif tool_name == "analyze_side_effect_risk":
            service = AdherenceService(db, DoseLogRepository(db), MedicationRepository(db))
            return await service.analyze_side_effect_risk(params.get("symptoms"))
            
        elif tool_name == "log_dose_taken":
            repo = DoseLogRepository(db)
            return await repo.create({
                "user_id": user_id,
                "medication_id": params.get("medication_id"),
                "scheduled_time": datetime.utcnow(),
                "taken_at": datetime.utcnow(),
                "status": "taken"
            })
            
        elif tool_name == "log_dose_missed":
            repo = DoseLogRepository(db)
            return await repo.create({
                "user_id": user_id,
                "medication_id": params.get("medication_id"),
                "scheduled_time": datetime.utcnow(),
                "status": "missed",
                "notes": params.get("notes")
            })
            
        else:
            raise HTTPException(status_code=400, detail="Unknown tool")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


async def handle_get_due_reminders(user_id: str) -> Dict:
    """Get all reminders that are due (scheduled time has passed and not sent)."""
    try:
        db = SessionLocal()
        now = datetime.utcnow()

        reminders = db.query(Reminder).filter(
            Reminder.userId == user_id,
            Reminder.sent == False,
            Reminder.scheduledTime <= now
        ).order_by(Reminder.scheduledTime.asc()).all()

        result = []
        for r in reminders:
            med = db.query(Medication).filter(Medication.id == r.medicationId).first()
            result.append({
                "id": r.id,
                "medicationId": r.medicationId,
                "medicationName": med.medicationName if med else "Unknown",
                "scheduledTime": r.scheduledTime.isoformat(),
                "sent": r.sent
            })

        db.close()
        return result
    except Exception as e:
        print("\n========== DUE REMINDERS ERROR ==========")
        traceback.print_exc()
        print("===========================================\n")
        raise HTTPException(status_code=500, detail=str(e))


async def handle_get_missed_reminders(user_id: str) -> Dict:
    """Get all doses that were logged as missed."""
    try:
        db = SessionLocal()

        logs = db.query(DoseLog).filter(
            DoseLog.userId == user_id,
            DoseLog.status == "missed"
        ).order_by(DoseLog.scheduledTime.desc()).limit(20).all()

        result = []
        for l in logs:
            med = db.query(Medication).filter(Medication.id == l.medicationId).first()
            result.append({
                "id": l.id,
                "medicationId": l.medicationId,
                "medicationName": med.medicationName if med else "Unknown",
                "scheduledTime": l.scheduledTime.isoformat(),
                "status": l.status
            })

        db.close()
        return result
    except Exception as e:
        print("\n========== MISSED REMINDERS ERROR ==========")
        traceback.print_exc()
        print("==============================================\n")
        raise HTTPException(status_code=500, detail=str(e))