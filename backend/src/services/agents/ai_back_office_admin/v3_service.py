import json
from datetime import datetime, timezone
from uuid import uuid4

from src.generated.prisma import Prisma
from src.services.agents.ai_back_office_admin.db_service import db

def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:6]}"

def _payload(payload):
    if hasattr(payload, "model_dump"):
        return payload.model_dump(exclude_none=True)
    return dict(payload)

def _time(value):
    if isinstance(value, datetime):
        return value.astimezone(timezone.utc).strftime("%H:%M")
    return datetime.now(timezone.utc).strftime("%H:%M")

def _dedupe_activity_log(items):
    seen = set()
    deduped = []
    for item in items or []:
        event = item.get("event") if isinstance(item, dict) else getattr(item, "event", None)
        key = event or str(item)
        if key in seen:
            continue
        seen.add(key)
        deduped.append(item)
    return deduped

async def init_v3_db():
    await seed_v3_if_empty()

async def seed_v3_if_empty():
    import os
    is_prod = os.getenv("ENV", "development").lower() == "production" or os.getenv("NODE_ENV", "").lower() == "production"

    if not is_prod:
        try:
            if await db.hitlqueue.count() == 0:
                await db.hitlqueue.create_many(
                    data=[
                        {"id": "hitl-001", "title": "Approve outbound cardiology referral letter for REF-1042", "module": "Referrals", "recommendation": "Send the referral packet after ECG and insurance authorization are attached.", "risk": "Missing ECG report and authorization can delay specialist acceptance.", "confidence": 76, "priority": "high", "patient_mrn": "MRN-88421", "status": "pending", "created_by": "AI Agent", "created_at": datetime.now(timezone.utc)},
                        {"id": "hitl-002", "title": "Review billing claim before submission for MRN-55218", "module": "Billing", "recommendation": "Verify signed consent and payer details before claim submission.", "risk": "Denial risk is elevated because signed consent is still missing.", "confidence": 69, "priority": "urgent", "patient_mrn": "MRN-55218", "status": "pending", "created_by": "AI Agent", "created_at": datetime.now(timezone.utc)},
                        {"id": "hitl-003", "title": "Escalate bed clearance dependency for CASE-2201", "module": "Operations", "recommendation": "Ask bed management to confirm discharge dependency and update the operations lead.", "risk": "Delayed clearance may block the afternoon admission queue.", "confidence": 81, "priority": "high", "patient_mrn": "", "status": "pending", "created_by": "AI Agent", "created_at": datetime.now(timezone.utc)},
                    ]
                )
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create HITL queue: {e}")

    try:
        if await db.agentsettings.count() == 0:
            await db.agentsettings.create(
                data={
                    "id": "default", "enabled": True, "require_hitl": True, "allow_auto_write": True, "max_actions_per_run": 4, "confidence_threshold": 82, "brand_voice": "concise, professional, clinically cautious", "guardrails": json.loads('{"no_clinical_advice": true, "do_not_invent_identifiers": true, "minimize_phi": true, "human_review_for_low_confidence": true}')
                }
            )
    except Exception as e:
        print(f"[Database Seed Warning] Failed to check/create agent settings: {e}")

    if not is_prod:
        try:
            if await db.sopdocument.count() == 0:
                await db.sopdocument.create_many(
                    data=[
                        {"id": "sop-intake", "title": "Patient Intake Checklist", "category": "Front Desk", "summary": "Required demographic, consent, payer, and referral-source checks before first appointment.", "owner": "Operations", "status": "indexed"},
                        {"id": "sop-referrals", "title": "Referral Packet Review", "category": "Referrals", "summary": "Steps for validating specialist routing, required documents, and follow-up ownership.", "owner": "Referral Lead", "status": "indexed"},
                        {"id": "sop-hitl", "title": "Human Review Rules", "category": "AI Governance", "summary": "When to approve, reject, or escalate AI-generated administrative actions.", "owner": "Compliance", "status": "indexed"},
                        {"id": "sop-billing", "title": "Claim Submission Readiness", "category": "Billing", "summary": "Documentation checks that reduce claim denial risk before submission.", "owner": "Billing Lead", "status": "indexed"},
                    ]
                )
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create SOP documents: {e}")

        try:
            if await db.staffmember.count() == 0:
                await db.staffmember.create_many(
                    data=[
                        {"id": "staff-001", "name": "Dr. Sara Lee", "role": "Cardiologist", "department": "Cardiology", "status": "available", "shift": "08:00-16:00"},
                        {"id": "staff-002", "name": "Nina Brooks", "role": "Referral Coordinator", "department": "Referrals", "status": "available", "shift": "09:00-17:00"},
                        {"id": "staff-003", "name": "Omar Reyes", "role": "Billing Coordinator", "department": "Billing", "status": "busy", "shift": "10:00-18:00"},
                    ]
                )
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create staff members: {e}")

        try:
            if await db.billinginvoice.count() == 0:
                await db.billinginvoice.create_many(
                    data=[
                        {"id": "inv-1001", "patient_mrn": "MRN-88421", "payer": "Aetna", "amount": 1240, "status": "pending_docs", "denial_risk": 64, "due_date": "2026-06-21"},
                        {"id": "inv-1002", "patient_mrn": "MRN-55218", "payer": "Blue Cross", "amount": 3180, "status": "ready_submit", "denial_risk": 28, "due_date": "2026-06-20"},
                        {"id": "inv-1003", "patient_mrn": "MRN-66109", "payer": "Self Pay", "amount": 420, "status": "paid", "denial_risk": 8, "due_date": "2026-06-18"},
                    ]
                )
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create billing invoices: {e}")

        try:
            if await db.refundrequest.count() == 0:
                await db.refundrequest.create_many(
                    data=[
                        {"id": "refd-301", "patient_mrn": "MRN-66109", "amount": 120, "reason": "Duplicate copay collected", "status": "review", "owner": "Billing Coordinator"},
                        {"id": "refd-302", "patient_mrn": "MRN-88421", "amount": 75, "reason": "Appointment rescheduled after prepay", "status": "approved", "owner": "Front Desk Lead"},
                    ]
                )
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create refund requests: {e}")

        try:
            if await db.operationalalert.count() == 0:
                await db.operationalalert.create_many(
                    data=[
                        {"id": "ops-001", "title": "Referral packet delays likely before 15:00", "module": "Referrals", "severity": "high", "status": "open", "detail": "Two pending referrals still have missing documents."},
                        {"id": "ops-002", "title": "Billing queue has one high denial-risk claim", "module": "Billing", "severity": "medium", "status": "open", "detail": "Invoice INV-1001 needs documentation review."},
                        {"id": "ops-003", "title": "Bed clearance dependency needs owner confirmation", "module": "Operations", "severity": "high", "status": "open", "detail": "CASE-2201 is waiting for bed management update."},
                    ]
                )
        except Exception as e:
            print(f"[Database Seed Warning] Failed to check/create operational alerts: {e}")

async def log_event(event: str, event_type: str = "system", actor: str = "System", entity_id: str = "", confidence: int | None = None):
    try:
        await db.activitylog.create(
            data={"event": event, "event_type": event_type, "actor": actor, "entity_id": entity_id, "confidence": confidence}
        )
    except Exception as e:
        print(f"[Warning] Failed to log event: {e}")

async def list_table(table: str):
    allowed = {"staff_members", "billing_invoices", "refund_requests", "operational_alerts"}
    if table not in allowed:
        raise ValueError("Invalid table")
    
    records = []
    try:
        if table == "staff_members":
            records = await db.staffmember.find_many(order={"created_at": "desc"})
        elif table == "billing_invoices":
            records = await db.billinginvoice.find_many(order={"created_at": "desc"})
        elif table == "refund_requests":
            records = await db.refundrequest.find_many(order={"created_at": "desc"})
        elif table == "operational_alerts":
            records = await db.operationalalert.find_many(order={"created_at": "desc"})
    except Exception as e:
        print(f"[Warning] Failed to list table {table}: {e}")
        
    return [r.model_dump() for r in records]

async def list_hitl_queue(status: str = "pending"):
    records = []
    try:
        if status == "all":
            records = await db.hitlqueue.find_many(order={"created_at": "desc"})
        else:
            records = await db.hitlqueue.find_many(where={"status": status}, order={"created_at": "desc"})
    except Exception as e:
        print(f"[Warning] Failed to list hitl queue: {e}")
    return [r.model_dump() for r in records]

async def create_hitl_item(payload):
    data = _payload(payload)
    actions = data.get("actions", [])
    if not isinstance(actions, str):
        actions_json = actions
    else:
        actions_json = json.loads(actions) if actions else []

    row = {
        "id": _new_id("hitl"),
        "title": data["title"],
        "module": data.get("module", "Operations"),
        "recommendation": data.get("recommendation", "Review the proposed administrative action."),
        "risk": data.get("risk", "Human approval requested before execution."),
        "confidence": int(data.get("confidence", 80)),
        "priority": data.get("priority", "medium"),
        "patient_mrn": data.get("patient_mrn", ""),
        "status": data.get("status", "pending"),
        "created_by": data.get("created_by", "AI Agent"),
        "created_at": datetime.now(timezone.utc),
        "actions": json.dumps(actions_json),
    }
    
    created = await db.hitlqueue.create(data=row)
    await log_event(f"HITL review created: {created.title}", "hitl", "AI Agent", created.id, created.confidence)
    return created.model_dump()

async def act_on_hitl_item(item_id: str, action: str, note: str = "", actor: str = "Admin"):
    status_map = {"approve": "approved", "reject": "rejected", "escalate": "escalated"}
    if action not in status_map:
        raise ValueError("Invalid HITL action")

    next_status = status_map[action]
    record = await db.hitlqueue.find_unique(where={"id": item_id})
    if not record or record.status != "pending":
        return record.model_dump() if record else None

    updated = await db.hitlqueue.update(where={"id": item_id}, data={"status": next_status, "updated_at": datetime.now(timezone.utc)})

    if next_status == "approved":
        from src.services.agents.ai_back_office_admin.agent_service import execute_action, ToolAction
        actions = updated.actions or []
        if isinstance(actions, str):
            try:
                actions = json.loads(actions)
            except Exception:
                actions = []
        for act in actions:
            try:
                if isinstance(act, str):
                    act = json.loads(act)
                tool_action = ToolAction(tool=act.get("tool", ""), args=act.get("args", {}))
                await execute_action(tool_action)
            except Exception as e:
                print(f"[HITL] Action execution failed: {e}")

    suffix = f" Note: {note}" if note else ""
    await log_event(f"HITL {item_id} {next_status}.{suffix}", "hitl", actor, item_id, updated.confidence)
    return updated.model_dump()

async def get_agent_config():
    try:
        config = await db.agentsettings.find_unique(where={"id": "default"})
        if config:
            return config.model_dump()
    except Exception as e:
        print(f"[Warning] Failed to get agent config: {e}")
    # Fallback default configuration
    return {"id": "default", "enabled": True, "require_hitl": True, "allow_auto_write": True, "max_actions_per_run": 4, "confidence_threshold": 82, "brand_voice": "concise, professional, clinically cautious", "guardrails": json.dumps({"no_clinical_advice": True})}

async def update_agent_config(payload):
    updates = _payload(payload)
    try:
        current = await get_agent_config()
        guardrails = current.get("guardrails") or {}
        if isinstance(guardrails, str):
            try:
                guardrails = json.loads(guardrails)
            except Exception:
                guardrails = {}
        if not isinstance(guardrails, dict):
            guardrails = {}

        if isinstance(updates.get("guardrails"), dict):
            guardrails.update(updates["guardrails"])
            
        next_config = {
            "enabled": updates.get("enabled", current.get("enabled")),
            "require_hitl": updates.get("require_hitl", current.get("require_hitl")),
            "allow_auto_write": updates.get("allow_auto_write", current.get("allow_auto_write")),
            "max_actions_per_run": updates.get("max_actions_per_run", current.get("max_actions_per_run")),
            "confidence_threshold": updates.get("confidence_threshold", current.get("confidence_threshold")),
            "brand_voice": updates.get("brand_voice", current.get("brand_voice")),
            "guardrails": json.dumps(guardrails),
            "updated_at": datetime.now(timezone.utc)
        }
        updated = await db.agentsettings.update(where={"id": "default"}, data=next_config)
        await log_event("Agent settings updated", "settings", "Admin", "default", None)
        return updated.model_dump()
    except Exception as e:
        print(f"[Warning] Failed to update agent config: {e}")
        return {}

async def list_audit_log(limit: int = 80):
    try:
        rows = await db.activitylog.find_many(order={"created_at": "desc"}, take=limit)
        return [{**row.model_dump(), "time": _time(row.created_at)} for row in rows]
    except Exception as e:
        print(f"[Warning] Failed to list audit log: {e}")
        return []

async def list_sop_docs():
    try:
        records = await db.sopdocument.find_many(order=[{"category": "asc"}, {"title": "asc"}])
        return [r.model_dump() for r in records]
    except Exception as e:
        print(f"[Warning] Failed to list SOP documents: {e}")
        return []

async def patient_catch_up(mrn: str):
    try:
        patient = await db.patient.find_unique(where={"mrn": mrn})
    except Exception:
        patient = None

    if not patient:
        return None

    try:
        appointments = await db.appointment.find_many(where={"patient_mrn": mrn}, order={"created_at": "desc"})
    except Exception:
        appointments = []

    try:
        referrals = await db.referral.find_many(where={"patient_mrn": mrn}, order={"created_at": "desc"})
    except Exception:
        referrals = []
    
    terms = [mrn] + [r.id for r in referrals]
    tasks = []
    for term in terms:
        try:
            t = await db.internaltask.find_many(where={"title": {"contains": term}}, order={"created_at": "desc"})
            tasks.extend(t)
        except Exception as e:
            print(f"[Warning] Failed to query internaltasks for catch up: {e}")
    # Deduplicate tasks
    seen_tasks = set()
    deduped_tasks = []
    for t in tasks:
        if t.id not in seen_tasks:
            seen_tasks.add(t.id)
            deduped_tasks.append(t)
    tasks = deduped_tasks

    open_referrals = [item for item in referrals if item.status not in ("completed", "rejected")]
    open_tasks = [item for item in tasks if item.status != "completed"]
    active_appointments = [item for item in appointments if item.status in ("scheduled", "confirmed")]
    
    risks = []
    if patient.missing and patient.missing != "none":
        risks.append(f"Patient intake missing: {patient.missing}")
    risks.extend(f"{r.id} missing: {r.missing}" for r in open_referrals if r.missing and r.missing != "none")
    
    actions = []
    if active_appointments:
        actions.append(f"Confirm upcoming appointment with {active_appointments[0].doctor} in {active_appointments[0].department}.")
    if open_referrals:
        actions.append(f"Review {len(open_referrals)} open referral(s) and attach missing documents.")
    if open_tasks:
        actions.append(f"Close or reassign {len(open_tasks)} open task(s) tied to this patient/case.")
    if not actions:
        actions.append("No immediate administrative action is visible from current records.")
        
    return {
        "mrn": mrn,
        "patient": patient.model_dump(),
        "summary": f"{patient.name} is marked as {patient.status}. Current admin view shows {len(active_appointments)} active appointment(s), {len(open_referrals)} open referral(s), and {len(open_tasks)} related open task(s).",
        "open_items": {
            "appointments": [a.model_dump() for a in active_appointments], 
            "referrals": [r.model_dump() for r in open_referrals], 
            "tasks": [t.model_dump() for t in open_tasks]
        },
        "risks": risks or ["No obvious administrative risk found in the current records."],
        "next_best_actions": actions,
    }

async def enrich_dashboard(summary: dict):
    try:
        hitl_pending = await db.hitlqueue.count(where={"status": "pending"})
    except Exception:
        hitl_pending = 0

    try:
        high_denial_risk = await db.billinginvoice.count(where={"denial_risk": {"gte": 60}, "status": {"not": "paid"}})
    except Exception:
        high_denial_risk = 0
    
    try:
        invoices = await db.billinginvoice.find_many(where={"status": {"in": ["paid", "approved", "ready_submit"]}})
        revenue_today = sum(int(inv.amount or 0) for inv in invoices)
    except Exception:
        invoices = []
        revenue_today = 0
    
    try:
        claims_pending = await db.billinginvoice.count(where={"status": {"not_in": ["paid", "rejected"]}})
    except Exception:
        claims_pending = 0

    try:
        alerts = await db.operationalalert.find_many(where={"status": {"not": "closed"}}, order={"created_at": "desc"}, take=5)
    except Exception:
        alerts = []
    
    kpis = summary.setdefault("kpis", {})
    pending_referrals = int(kpis.get("pending_referrals", 0))
    urgent_items = int(kpis.get("urgent_items", 0))
    
    kpis["hitl_pending"] = hitl_pending
    kpis["high_denial_risk"] = high_denial_risk
    kpis["revenue_today"] = revenue_today
    kpis["claims"] = {**kpis.get("claims", {}), "pending": claims_pending}
    
    score = max(55, min(96, 94 - pending_referrals * 3 - urgent_items * 4 - hitl_pending * 2 - high_denial_risk * 3))
    summary["confidence"] = {"score": score, "label": "stable" if score >= 85 else "review needed" if score >= 72 else "at risk"}
    summary["roi"] = {
        "hours_saved": 124 + pending_referrals * 3 + int(kpis.get("open_tasks", 0)) * 2,
        "automation_rate": max(45, min(91, 74 - hitl_pending + max(0, 4 - urgent_items))),
        "task_success": max(70, min(98, 93 - urgent_items * 3 - high_denial_risk * 2)),
    }
    
    summary["bottlenecks"] = [
        {"module": item.module, "severity": item.severity, "message": item.title, "recommended_action": item.detail}
        for item in alerts
    ]
    summary["activity_log"] = _dedupe_activity_log(summary.get("activity_log", []))
    return summary

async def create_staff_member(payload) -> dict:
    data = _payload(payload)
    if "id" not in data or not data["id"]:
        data["id"] = _new_id("staff")
    data["created_at"] = datetime.now(timezone.utc)
    created = await db.staffmember.create(data=data)
    await log_event(f"Staff member {created.name} registered", "staff", "Admin", created.id)
    return created.model_dump()

async def update_staff_member(staff_id: str, payload) -> dict:
    data = _payload(payload)
    updated = await db.staffmember.update(where={"id": staff_id}, data=data)
    await log_event(f"Staff member {updated.name} updated", "staff", "Admin", staff_id)
    return updated.model_dump()

async def update_billing_invoice(invoice_id: str, payload) -> dict:
    data = _payload(payload)
    # Ensure any Decimal/float amount is handled correctly
    if "amount" in data and data["amount"] is not None:
        from decimal import Decimal
        data["amount"] = Decimal(str(data["amount"]))
    updated = await db.billinginvoice.update(where={"id": invoice_id}, data=data)
    await log_event(f"Invoice {invoice_id} updated: {data}", "billing", "Admin", invoice_id)
    return updated.model_dump()

async def update_refund_request(refund_id: str, payload) -> dict:
    data = _payload(payload)
    # Ensure amount Decimal conversion if updated
    if "amount" in data and data["amount"] is not None:
        from decimal import Decimal
        data["amount"] = Decimal(str(data["amount"]))
    updated = await db.refundrequest.update(where={"id": refund_id}, data=data)
    await log_event(f"Refund request {refund_id} updated: {data}", "refund", "Admin", refund_id)
    return updated.model_dump()

async def update_operational_alert_status(alert_id: str, status: str) -> dict:
    updated = await db.operationalalert.update(where={"id": alert_id}, data={"status": status})
    await log_event(f"Operational alert {alert_id} marked {status}", "operations", "Admin", alert_id)
    return updated.model_dump()
