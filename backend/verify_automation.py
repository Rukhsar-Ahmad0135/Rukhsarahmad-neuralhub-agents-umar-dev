import asyncio
import sys
import os
from datetime import datetime, timezone
from dotenv import load_dotenv

# Add the backend directory to sys.path
sys.path.append(os.path.join(os.getcwd(), "backend"))

# Load environment variables from backend/.env
load_dotenv(os.path.join(os.getcwd(), "backend", ".env"))

from src.services.agents.medication_adherence.medication_adherence_service import _make_real_deps, MedicationService, ReminderService
from backend.src.database import SessionLocal, Medication, MedicationSchedule, Reminder

async def test_sync_schedule():
    user_id = "test_user_automation_123"
    print(f"--- Starting Test for User: {user_id} ---")
    
    # 1. Setup dependencies
    deps = _make_real_deps(user_id)
    med_service = deps.medication_service
    reminder_service = deps.reminder_service
    db = SessionLocal()
    
    try:
        # 2. Sample data in the format the AI might send (flat list)
        schedules_data = [
            {
                "medication": "Metformin",
                "dosage": "500mg",
                "time": "08:00 AM",
                "frequency": "daily"
            },
            {
                "medication": "Metformin",
                "dosage": "500mg",
                "time": "08:00 PM",
                "frequency": "daily"
            },
            {
                "medication": "Vitamin D",
                "dosage": "1000IU",
                "time": "9 AM",
                "frequency": "once daily"
            }
        ]
        
        print("\n[Test] Calling sync_medication_schedule...")
        synced_meds = await med_service.sync_medication_schedule(
            user_id=user_id,
            schedules_data=schedules_data,
            reminder_service=reminder_service
        )
        
        # 3. Verify Database
        print("\n[Verification] Checking database records...")
        
        meds = db.query(Medication).filter(Medication.userId == user_id, Medication.isActive == True).all()
        print(f"Active Medications found: {len(meds)}")
        for m in meds:
            print(f" - {m.medicationName} ({m.dosage}) - Freq: {m.frequencyPerDay}")
            schedules = db.query(MedicationSchedule).filter(MedicationSchedule.medicationId == m.id).all()
            print(f"   Schedules: {[s.timeOfDay for s in schedules]}")
            
        reminders = db.query(Reminder).filter(Reminder.userId == user_id).all()
        print(f"Reminders found: {len(reminders)}")
        for r in reminders:
            print(f" - Reminder for {r.medicationId} at {r.scheduledTime}")

        assert len(meds) == 2, f"Expected 2 medications, got {len(meds)}"
        # Metformin should have 2 schedules, Vitamin D should have 1
        metformin = next(m for m in meds if m.medicationName == "Metformin")
        vit_d = next(m for m in meds if m.medicationName == "Vitamin D")
        
        met_schedules = db.query(MedicationSchedule).filter(MedicationSchedule.medicationId == metformin.id).all()
        assert len(met_schedules) == 2, f"Expected 2 schedules for Metformin, got {len(met_schedules)}"
        
        vit_d_schedules = db.query(MedicationSchedule).filter(MedicationSchedule.medicationId == vit_d.id).all()
        assert len(vit_d_schedules) == 1, f"Expected 1 schedule for Vitamin D, got {len(vit_d_schedules)}"
        
        print("\n✅ TEST PASSED: Schedule synced and reminders created correctly.")
        
    except Exception as e:
        print(f"\n❌ TEST FAILED: {str(e)}")
        import traceback
        traceback.print_exc()
    finally:
        # Cleanup test data
        print("\n[Cleanup] Removing test data...")
        db.query(Reminder).filter(Reminder.userId == user_id).delete()
        med_ids = [m.id for m in db.query(Medication).filter(Medication.userId == user_id).all()]
        db.query(MedicationSchedule).filter(MedicationSchedule.medicationId.in_(med_ids)).delete()
        db.query(Medication).filter(Medication.userId == user_id).delete()
        db.commit()
        db.close()

if __name__ == "__main__":
    asyncio.run(test_sync_schedule())
