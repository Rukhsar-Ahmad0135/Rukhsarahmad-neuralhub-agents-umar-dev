from typing import Literal, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from src.controllers.agents.ai_back_office_admin import operations_controller

router = APIRouter(prefix="/ops", tags=["Medical Admin Operations"])


class PatientCreate(BaseModel):
    mrn: str = Field(..., min_length=2)
    name: str = Field(..., min_length=2)
    dob: str = ""
    phone: str = ""
    status: str = "outpatient"
    missing: str = "none"


class AppointmentCreate(BaseModel):
    patient_mrn: str
    doctor: str
    department: str
    slot_time: str
    status: str = "scheduled"


class ReferralCreate(BaseModel):
    patient_mrn: str
    specialty: str
    reason: str
    status: str = "pending"
    missing: str = "none"


class TaskCreate(BaseModel):
    title: str
    department: str
    owner: str = "Unassigned"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due: Optional[str] = None
    status: str = "open"


class StatusUpdate(BaseModel):
    status: str


class StaffCreate(BaseModel):
    name: str = Field(..., min_length=2)
    role: str = Field(..., min_length=2)
    department: str = ""
    status: str = "available"
    shift: str = "09:00 - 17:00"


class StaffUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    department: Optional[str] = None
    status: Optional[str] = None
    shift: Optional[str] = None


class BillingUpdate(BaseModel):
    status: Optional[str] = None
    denial_risk: Optional[int] = None


class RefundUpdate(BaseModel):
    status: Optional[str] = None


class BedsUpdate(BaseModel):
    icu: int
    general: int
    emergency: int



@router.get("/dashboard")
async def dashboard():
    return await operations_controller.get_dashboard()


@router.get("/patients")
async def list_patients():
    return await operations_controller.list_patients()


@router.post("/patients")
async def create_patient(payload: PatientCreate):
    return await operations_controller.create_patient(payload)


@router.post("/patients/{mrn}/summary")
async def patient_summary(mrn: str):
    summary = await operations_controller.patient_summary(mrn)
    if not summary:
        raise HTTPException(status_code=404, detail="Patient not found")
    return summary


@router.get("/appointments")
async def list_appointments():
    return await operations_controller.list_appointments()


@router.post("/appointments")
async def create_appointment(payload: AppointmentCreate):
    return await operations_controller.create_appointment(payload)


@router.patch("/appointments/{appointment_id}/status")
async def update_appointment_status(appointment_id: str, payload: StatusUpdate):
    updated = await operations_controller.update_appointment_status(
        appointment_id, payload.status
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return updated


@router.get("/referrals")
async def list_referrals():
    return await operations_controller.list_referrals()


@router.post("/referrals")
async def create_referral(payload: ReferralCreate):
    return await operations_controller.create_referral(payload)


@router.patch("/referrals/{referral_id}/status")
async def update_referral_status(referral_id: str, payload: StatusUpdate):
    updated = await operations_controller.update_referral_status(referral_id, payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Referral not found")
    return updated


@router.get("/tasks")
async def list_tasks():
    return await operations_controller.list_tasks()


@router.post("/tasks")
async def create_task(payload: TaskCreate):
    return await operations_controller.create_task(payload)


@router.patch("/tasks/{task_id}/status")
async def update_task_status(task_id: str, payload: StatusUpdate):
    updated = await operations_controller.update_task_status(task_id, payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return updated


@router.get("/staff")
async def list_staff():
    return await operations_controller.list_staff()


@router.get("/billing")
async def list_billing():
    return await operations_controller.list_billing()


@router.get("/refunds")
async def list_refunds():
    return await operations_controller.list_refunds()


@router.get("/operational-alerts")
async def list_operational_alerts():
    return await operations_controller.list_alerts()


@router.get("/audit-log")
async def audit_log():
    return await operations_controller.get_audit_log()


@router.get("/sop-docs")
async def sop_docs():
    return await operations_controller.get_sop_docs()


@router.post("/staff")
async def create_staff(payload: StaffCreate):
    return await operations_controller.create_staff(payload)


@router.patch("/staff/{staff_id}")
async def update_staff(staff_id: str, payload: StaffUpdate):
    updated = await operations_controller.update_staff(staff_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return updated


@router.patch("/billing/{invoice_id}")
async def update_billing(invoice_id: str, payload: BillingUpdate):
    updated = await operations_controller.update_billing(invoice_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Billing invoice not found")
    return updated


@router.patch("/refunds/{refund_id}")
async def update_refund(refund_id: str, payload: RefundUpdate):
    updated = await operations_controller.update_refund(refund_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Refund request not found")
    return updated


@router.patch("/beds")
async def update_beds(payload: dict[str, int]):
    return await operations_controller.update_beds(payload)


@router.patch("/operational-alerts/{alert_id}/status")
async def update_alert_status(alert_id: str, payload: StatusUpdate):
    updated = await operations_controller.update_alert_status(alert_id, payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Operational alert not found")
    return updated
