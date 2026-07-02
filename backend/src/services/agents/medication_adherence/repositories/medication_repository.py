from sqlalchemy.orm import Session
from typing import List, Optional
from src.database import Medication, MedicationSchedule

class MedicationRepository:
    def __init__(self, db: Session):
        self.db = db

    async def get_active_medications(self, user_id: str) -> List[Medication]:
        return self.db.query(Medication).filter(
            Medication.userId == user_id,
            Medication.isActive == True
        ).all()

    async def get_low_stock_medications(self, user_id: str) -> List[Medication]:
        return self.db.query(Medication).filter(
            Medication.userId == user_id,
            Medication.isActive == True,
            Medication.remainingQuantity <= Medication.lowStockThreshold
        ).all()

    async def get_by_id(self, medication_id: str) -> Optional[Medication]:
        return self.db.query(Medication).filter(Medication.id == medication_id).first()

    async def get_by_name(self, user_id: str, name: str) -> Optional[Medication]:
        return self.db.query(Medication).filter(
            Medication.userId == user_id,
            Medication.medicationName.ilike(name)
        ).first()

    async def create_medication(self, user_id: str, medication_name: str, dosage: str, frequency_per_day: int, schedule_times: list[str]) -> Medication:
        import uuid
        med_id = str(uuid.uuid4())
        medication = Medication(
            id=med_id,
            userId=user_id,
            medicationName=medication_name,
            dosage=dosage,
            frequencyPerDay=frequency_per_day,
            isActive=True
        )
        self.db.add(medication)
        self.db.flush()
        for time_of_day in schedule_times:
            schedule = MedicationSchedule(
                id=str(uuid.uuid4()),
                medicationId=med_id,
                timeOfDay=time_of_day,
                dosage=dosage,
                isActive=True
            )
            self.db.add(schedule)
        self.db.commit()
        self.db.refresh(medication)
        return medication

    async def sync_medications(self, user_id: str, meds_data: List[dict]) -> List[Medication]:
        """
        Synchronize medications for a user.
        meds_data: List of dicts with {medication, dosage, frequency, times/time}
        """
        import uuid
        
        grouped_data = {}
        for item in meds_data:
            name = item.get("medication")
            if not name: continue
            
            if name not in grouped_data:
                grouped_data[name] = {
                    "medication": name,
                    "dosage": item.get("dosage", ""),
                    "frequency": item.get("frequency", 1),
                    "times": []
                }
            
            if "time" in item:
                grouped_data[name]["times"].append(item["time"])
            elif "times" in item:
                if isinstance(item["times"], list):
                    grouped_data[name]["times"].extend(item["times"])
                else:
                    grouped_data[name]["times"].append(item["times"])
        
        current_meds = await self.get_active_medications(user_id)
        current_meds_map = {m.medicationName.lower(): m for m in current_meds}
        
        synced_meds = []
        synced_ids = set()
        
        for name, med_item in grouped_data.items():
            dosage = med_item["dosage"]
            freq = med_item["frequency"]
            
            if isinstance(freq, str):
                # Try to parse frequency if it's a string like "twice daily"
                lower_freq = freq.lower()
                if "twice" in lower_freq or "2" in lower_freq: freq = 2
                elif "thrice" in lower_freq or "3" in lower_freq: freq = 3
                elif "once" in lower_freq or "daily" in lower_freq or "1" in lower_freq: freq = 1
                else: freq = len(med_item["times"]) if med_item["times"] else 1
            
            times = med_item["times"]
            if not times:
                # If no times provided, we can't really schedule it properly, 
                # but we'll try to keep it as 1 dose at 08:00 AM as fallback
                times = ["08:00 AM"]
            
            if name.lower() in current_meds_map:
                # Update existing
                med = current_meds_map[name.lower()]
                med.dosage = dosage
                med.frequencyPerDay = freq
                med.isActive = True
                
                # Replace schedules
                # Delete old schedules for this medication
                self.db.query(MedicationSchedule).filter(MedicationSchedule.medicationId == med.id).delete()
                
                # Add new schedules
                for t in times:
                    sch = MedicationSchedule(
                        id=str(uuid.uuid4()),
                        medicationId=med.id,
                        timeOfDay=t,
                        dosage=dosage,
                        isActive=True
                    )
                    self.db.add(sch)
                
                synced_meds.append(med)
                synced_ids.add(med.id)
            else:
                # Create new
                new_med = await self.create_medication(user_id, name, dosage, freq, times)
                synced_meds.append(new_med)
                synced_ids.add(new_med.id)
        
        # 3. Deactivate medications not in the sync list
        for med in current_meds:
            if med.id not in synced_ids:
                med.isActive = False
        
        self.db.commit()
        return synced_meds

    async def delete_medication(self, medication_id: str, user_id: str) -> bool:
        med = self.db.query(Medication).filter(
            Medication.id == medication_id,
            Medication.userId == user_id
        ).first()
        if not med:
            return False
        med.isActive = False
        self.db.commit()
        return True
