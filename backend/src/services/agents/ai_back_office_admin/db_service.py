import os
import json
from datetime import datetime, timezone
from uuid import uuid4

from src.generated.prisma import Prisma
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv()

# Fetch variables
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL is missing. Add your Postgres connection string in backend/.env.")

db = Prisma()

async def init_db():
    await seed_if_empty()

def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:6]}"

def _now_event_time(value):
    if isinstance(value, datetime):
        return value.astimezone(timezone.utc).strftime("%H:%M")
    return datetime.now(timezone.utc).strftime("%H:%M")

async def seed_if_empty():
    if os.getenv("ENV", "development").lower() == "production" or os.getenv("NODE_ENV", "").lower() == "production":
        print("[Database] Skipping mock data seeding in production.")
        return
    seed_patients = [
        {"id": "pat-001", "mrn": "MRN-88421", "name": "Avery Johnson", "dob": "1982-04-18", "phone": "(555) 201-4481", "status": "outpatient", "missing": "insurance authorization"},
        {"id": "pat-002", "mrn": "MRN-55218", "name": "Maya Patel", "dob": "1976-11-03", "phone": "(555) 913-0072", "status": "admitted", "missing": "signed consent"},
        {"id": "pat-003", "mrn": "MRN-66109", "name": "Noah Williams", "dob": "1991-07-22", "phone": "(555) 330-9912", "status": "scheduled", "missing": "none"},
    ]
    for p in seed_patients:
        try:
            existing_mrn = await db.patient.find_unique(where={"mrn": p["mrn"]})
            if not existing_mrn:
                existing_id = await db.patient.find_unique(where={"id": p["id"]})
                if not existing_id:
                    await db.patient.create(data=p)
                else:
                    p_copy = p.copy()
                    del p_copy["id"]
                    await db.patient.create(data=p_copy)
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create patient {p['mrn']}: {e}")

    try:
        if await db.appointment.count() == 0:
            await db.appointment.create_many(
                data=[
                    {"id": "appt-771", "patient_mrn": "MRN-88421", "doctor": "Dr. Sara Lee", "department": "Cardiology", "slot_time": "2026-06-18T09:30", "status": "scheduled"},
                    {"id": "appt-812", "patient_mrn": "MRN-66109", "doctor": "Dr. Omar Khan", "department": "Neurology", "slot_time": "2026-06-18T11:00", "status": "confirmed"},
                ]
            )
    except Exception as e:
        print(f"[Database Seed Warning] Failed to check/create appointments: {e}")

    try:
        if await db.referral.count() == 0:
            await db.referral.create_many(
                data=[
                    {"id": "ref-1042", "patient_mrn": "MRN-88421", "specialty": "Cardiology", "reason": "GP follow-up request", "status": "pending_info", "missing": "insurance authorization, recent ECG report"},
                    {"id": "ref-2091", "patient_mrn": "MRN-55218", "specialty": "Neurology", "reason": "External clinic referral", "status": "ready_review", "missing": "none"},
                ]
            )
    except Exception as e:
        print(f"[Database Seed Warning] Failed to check/create referrals: {e}")

    try:
        if await db.internaltask.count() == 0:
            await db.internaltask.create_many(
                data=[
                    {"id": "task-001", "title": "Request ECG report for REF-1042", "department": "Referrals", "owner": "Referral Coordinator", "priority": "high", "due": "2026-06-17T15:00", "status": "open"},
                    {"id": "task-002", "title": "Confirm bed clearance for CASE-2201", "department": "Bed Management", "owner": "Operations Lead", "priority": "urgent", "due": "2026-06-17T13:00", "status": "in_progress"},
                ]
            )
    except Exception as e:
        print(f"[Database Seed Warning] Failed to check/create internal tasks: {e}")

    try:
        if await db.activitylog.count() == 0:
            await db.activitylog.create_many(
                data=[
                    {"event": "Referral REF-1042 flagged for missing insurance authorization"},
                    {"event": "Appointment APPT-771 scheduled with Cardiology"},
                    {"event": "Task created for ECG follow-up"},
                ]
            )
    except Exception as e:
        print(f"[Database Seed Warning] Failed to check/create activity log: {e}")


async def log_event(event: str):
    try:
        await db.activitylog.create(data={"event": event})
    except Exception as e:
        print(f"[Warning] Failed to log event: {e}")

async def list_records(table: str):
    allowed = {"patients", "appointments", "referrals", "internal_tasks"}
    if table not in allowed:
        raise ValueError("Invalid table")
    
    records = []
    try:
        if table == "patients":
            records = await db.patient.find_many(order={"created_at": "desc"})
        elif table == "appointments":
            records = await db.appointment.find_many(order={"created_at": "desc"})
        elif table == "referrals":
            records = await db.referral.find_many(order={"created_at": "desc"})
        elif table == "internal_tasks":
            records = await db.internaltask.find_many(order={"created_at": "desc"})
    except Exception as e:
        print(f"[Warning] Failed to list table {table}: {e}")
        
    return [r.model_dump() for r in records]

async def create_patient(payload):
    data = payload.model_dump()
    data["id"] = _new_id("pat")
    created = await db.patient.create(data=data)
    await log_event(f"Patient {created.mrn} registered")
    return created.model_dump()

async def create_appointment(payload):
    data = payload.model_dump()
    data["id"] = _new_id("appt")
    created = await db.appointment.create(data=data)
    await log_event(f"Appointment booked for {created.patient_mrn} with {created.doctor}")
    return created.model_dump()

async def create_referral(payload):
    data = payload.model_dump()
    data["id"] = _new_id("ref")
    created = await db.referral.create(data=data)
    await log_event(f"Referral created for {created.patient_mrn} to {created.specialty}")
    return created.model_dump()

async def create_task(payload):
    data = payload.model_dump()
    data["id"] = _new_id("task")
    created = await db.internaltask.create(data=data)
    await log_event(f"Task created: {created.title}")
    return created.model_dump()

async def update_status(table: str, record_id: str, status: str):
    if table == "referrals":
        log_label = "Referral"
        model = db.referral
    elif table == "internal_tasks":
        log_label = "Task"
        model = db.internaltask
    elif table == "appointments":
        log_label = "Appointment"
        model = db.appointment
    else:
        raise ValueError("Invalid table")

    record = await model.find_unique(where={"id": record_id})
    if not record:
        return None
    
    if record.status != status:
        updated = await model.update(where={"id": record_id}, data={"status": status})
        await log_event(f"{log_label} {record_id} marked {status}")
        return updated.model_dump()
    return record.model_dump()

async def get_beds():
    try:
        config = await db.agentsettings.find_unique(where={"id": "default"})
        if config:
            gr = config.guardrails
            if gr:
                if isinstance(gr, str):
                    try:
                        gr = json.loads(gr)
                    except Exception:
                        gr = {}
                if "bed_availability" in gr:
                    return gr["bed_availability"]
    except Exception as e:
        print(f"[Warning] Failed to get beds config: {e}")
    return {"icu": 2, "general": 14, "emergency": 3}

async def update_beds(beds: dict):
    try:
        config = await db.agentsettings.find_unique(where={"id": "default"})
        gr = {}
        if config:
            gr = config.guardrails or {}
            if isinstance(gr, str):
                try:
                    gr = json.loads(gr)
                except Exception:
                    gr = {}
        gr["bed_availability"] = beds
        await db.agentsettings.update(
            where={"id": "default"},
            data={"guardrails": json.dumps(gr)}
        )
        return gr["bed_availability"]
    except Exception as e:
        print(f"[Warning] Failed to update beds: {e}")
        return beds

async def dashboard_summary():
    try:
        appointments_today = await db.appointment.count()
    except Exception:
        appointments_today = 0

    try:
        pending_referrals = await db.referral.count(where={"status": {"not_in": ["completed", "rejected"]}})
    except Exception:
        pending_referrals = 0

    try:
        open_tasks = await db.internaltask.count(where={"status": {"not": "completed"}})
    except Exception:
        open_tasks = 0

    try:
        urgent_items = await db.internaltask.count(where={"priority": "urgent", "status": {"not": "completed"}})
    except Exception:
        urgent_items = 0
    
    try:
        activity = await db.activitylog.find_many(order={"created_at": "desc"}, take=20)
    except Exception:
        activity = []

    beds_availability = await get_beds()

    return {
        "kpis": {
            "appointments_today": appointments_today,
            "pending_referrals": pending_referrals,
            "open_tasks": open_tasks,
            "urgent_items": urgent_items,
            "bed_availability": beds_availability,
            "claims": {"approved": 18, "pending": 7, "rejected": 2},
            "low_stock_alerts": 4,
            "revenue_today": 18420,
        },
        "activity_log": [
            {"time": _now_event_time(item.created_at), "event": item.event}
            for item in activity
        ],
    }

async def get_referrals_by_mrn(mrn: str):
    """Fetch all referrals for a given patient MRN via Prisma."""
    try:
        records = await db.referral.find_many(
            where={"patient_mrn": mrn},
            order={"created_at": "desc"}
        )
        return [r.model_dump() for r in records]
    except Exception as e:
        print(f"[Warning] Failed to query referrals by MRN: {e}")
        return []

async def delete_patient(mrn: str):
    """Delete patient and all related referrals and appointments."""
    await db.appointment.delete_many(where={"patient_mrn": mrn})
    await db.referral.delete_many(where={"patient_mrn": mrn})
    patient = await db.patient.find_unique(where={"mrn": mrn})
    if not patient:
        return None
    deleted = await db.patient.delete(where={"mrn": mrn})
    await log_event(f"Patient {mrn} deleted")
    return deleted.model_dump()
