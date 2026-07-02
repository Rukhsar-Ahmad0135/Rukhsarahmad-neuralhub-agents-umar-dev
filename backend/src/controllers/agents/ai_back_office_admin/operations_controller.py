from typing import Dict, Any, List
from src.services.agents.ai_back_office_admin import db_service, v3_service


async def get_dashboard() -> Dict[str, Any]:
    """Get enriched dashboard summary."""
    return await v3_service.enrich_dashboard(await db_service.dashboard_summary())


async def list_patients() -> List[Dict[str, Any]]:
    return await db_service.list_records("patients")


async def create_patient(payload) -> Dict[str, Any]:
    return await db_service.create_patient(payload)


async def patient_summary(mrn: str) -> Dict[str, Any]:
    return await v3_service.patient_catch_up(mrn)


async def list_appointments() -> List[Dict[str, Any]]:
    return await db_service.list_records("appointments")


async def create_appointment(payload) -> Dict[str, Any]:
    return await db_service.create_appointment(payload)


async def update_appointment_status(appointment_id: str, status: str) -> Dict[str, Any]:
    return await db_service.update_status("appointments", appointment_id, status)


async def list_referrals() -> List[Dict[str, Any]]:
    return await db_service.list_records("referrals")


async def create_referral(payload) -> Dict[str, Any]:
    return await db_service.create_referral(payload)


async def update_referral_status(referral_id: str, status: str) -> Dict[str, Any]:
    return await db_service.update_status("referrals", referral_id, status)


async def list_tasks() -> List[Dict[str, Any]]:
    return await db_service.list_records("internal_tasks")


async def create_task(payload) -> Dict[str, Any]:
    return await db_service.create_task(payload)


async def update_task_status(task_id: str, status: str) -> Dict[str, Any]:
    return await db_service.update_status("internal_tasks", task_id, status)


async def list_staff() -> List[Dict[str, Any]]:
    return await v3_service.list_table("staff_members")


async def list_billing() -> List[Dict[str, Any]]:
    return await v3_service.list_table("billing_invoices")


async def list_refunds() -> List[Dict[str, Any]]:
    return await v3_service.list_table("refund_requests")


async def list_alerts() -> List[Dict[str, Any]]:
    return await v3_service.list_table("operational_alerts")


async def get_audit_log() -> List[Dict[str, Any]]:
    return await v3_service.list_audit_log()


async def get_sop_docs() -> List[Dict[str, Any]]:
    return await v3_service.list_sop_docs()


async def create_staff(payload) -> Dict[str, Any]:
    return await v3_service.create_staff_member(payload)


async def update_staff(staff_id: str, payload) -> Dict[str, Any]:
    return await v3_service.update_staff_member(staff_id, payload)


async def update_billing(invoice_id: str, payload) -> Dict[str, Any]:
    return await v3_service.update_billing_invoice(invoice_id, payload)


async def update_refund(refund_id: str, payload) -> Dict[str, Any]:
    return await v3_service.update_refund_request(refund_id, payload)


async def update_beds(beds: dict) -> Dict[str, Any]:
    return await db_service.update_beds(beds)


async def update_alert_status(alert_id: str, status: str) -> Dict[str, Any]:
    return await v3_service.update_operational_alert_status(alert_id, status)
