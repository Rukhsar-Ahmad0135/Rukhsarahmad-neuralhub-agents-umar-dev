import json
import re
from typing import Any, Dict, List, Optional

from groq import Groq
from pydantic import BaseModel, Field

from src.config import get_settings
from src.services.agents.ai_back_office_admin import db_service, v3_service

settings = get_settings()
client = Groq(api_key=settings.GROQ_API_KEY)
MODEL_NAME = "llama-3.3-70b-versatile"

TOOL_GUIDE = """
--- READ / QUERY TOOLS ---
1. get_patient_catch_up – required: patient_mrn
   Returns: patient details, ALL referrals, open appointments, open tasks, risks, actions

2. list_patients – no args – Returns all patients
3. list_appointments – no args – Returns all appointments
4. list_referrals – no args – Returns all referrals
5. list_tasks – no args – Returns all tasks
6. list_staff – no args – Returns all staff
7. list_hitl_queue – optional status (pending/all)
8. list_billing_invoices – no args
9. list_refund_requests – no args
10. list_operational_alerts – no args
11. list_sop_documents – no args
12. get_audit_log – optional limit (default 50)
13. get_dashboard_summary – no args
14. get_available_doctors – no args
15. get_bed_availability – no args
16. get_billing_overview – no args

--- WRITE / ACTION TOOLS ---
17. create_patient – required: mrn, name; optional: dob, phone, status, missing
18. rename_patient – required: mrn, new_name
19. book_appointment – required: patient_mrn, doctor, department, slot_time; optional: status
20. create_referral – required: patient_mrn, specialty, reason; optional: status, missing
21. create_task – required: title, department; optional: owner, priority, due, status
22. update_referral_status – required: referral_id, status
23. update_task_status – required: task_id, status
24. create_hitl_item – required: title, module, recommendation; optional: risk, confidence, priority, patient_mrn
25. review_hitl_item – required: item_id, action (approve/reject/escalate); optional: note, actor
26. delete_patient – required: mrn

RULES:
- For general questions, return NO actions and a friendly summary.
- For patient-specific questions, ONLY use get_patient_catch_up.
- For listing ALL records, use the appropriate list_* tool.
- For write operations, set needs_confirmation = true.
- NEVER use more than ONE read tool for a single question.
"""


class ToolAction(BaseModel):
    tool: str
    args: Dict[str, Any] = Field(default_factory=dict)


class AgentPlan(BaseModel):
    summary: str
    needs_confirmation: bool = False
    actions: List[ToolAction] = Field(default_factory=list)
    confidence: int = Field(default=100, ge=0, le=100)


class DictPayload:
    def __init__(self, data: Dict[str, Any]):
        self.data = data

    def model_dump(self, **_kwargs):
        return self.data


def _json_from_text(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"```$", "", cleaned).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
        if match:
            return json.loads(match.group(0))
        raise


def _clean_mrn(mrn: str) -> str:
    """Remove duplicate MRN- prefixes and clean up the value."""
    if not mrn:
        return mrn
    if mrn.startswith("MRN-"):
        cleaned = re.sub(r"^(MRN-)+", "MRN-", mrn)
        return cleaned
    return f"MRN-{mrn}"


def _format_patient(pat: Dict) -> str:
    mrn = pat.get("mrn", "")
    if mrn and not mrn.startswith("MRN-"):
        mrn = f"MRN-{mrn}"
    return f"{pat['name']} ({mrn}) – Status: {pat.get('status', 'N/A')}"


def _format_referral(ref: Dict) -> str:
    return f"#{ref['id']} – {ref['specialty']} (Status: {ref['status']}) – Reason: {ref.get('reason', 'N/A')}"


def _format_appointment(app: Dict) -> str:
    return f"Dr. {app['doctor']} – {app['department']} at {app['slot_time']} (Status: {app['status']})"


def _format_task(task: Dict) -> str:
    return f"\"{task['title']}\" – Dept: {task['department']}, Owner: {task.get('owner', 'Unassigned')}, Priority: {task.get('priority', 'medium')} (Status: {task['status']})"


def _format_staff(member: Dict) -> str:
    return f"{member['name']} – {member['role']}, Dept: {member['department']} (Shift: {member.get('shift', 'N/A')})"


def _format_hitl(item: Dict) -> str:
    return f"{item['title']} – Module: {item['module']}, Priority: {item['priority']} (Confidence: {item.get('confidence', 0)}%)"


def _format_invoice(inv: Dict) -> str:
    return f"#{inv['id']} – Patient: {inv['patient_mrn']}, Amount: ${inv['amount']}, Risk: {inv.get('denial_risk', 0)}%"


def _format_refund(ref: Dict) -> str:
    return f"#{ref['id']} – Patient: {ref['patient_mrn']}, Amount: ${ref['amount']}, Reason: {ref['reason']} (Status: {ref['status']})"


def _format_alert(alert: Dict) -> str:
    return (
        f"{alert['title']} (Severity: {alert['severity']}) – {alert.get('detail', '')}"
    )


def _format_sop(doc: Dict) -> str:
    return f"{doc['title']} – Category: {doc['category']}, Owner: {doc['owner']}"


def _format_list(items: List[Dict], formatter) -> str:
    if not items:
        return "No records found."
    return "\n".join(formatter(item) for item in items)


async def build_plan(
    command: str,
    history: Optional[List[Dict[str, str]]] = None,
    config: Optional[Dict[str, Any]] = None,
) -> AgentPlan:
    if config is None:
        config = await v3_service.get_agent_config()

    brand_voice = config.get(
        "brand_voice", "concise, professional, clinically cautious"
    )
    guardrails = config.get("guardrails") or {}
    if isinstance(guardrails, str):
        try:
            guardrails = json.loads(guardrails)
        except Exception:
            guardrails = {}
    if not isinstance(guardrails, dict):
        guardrails = {}
    guardrails_str = "\n".join([f"- {k}: {v}" for k, v in guardrails.items() if v])

    context = ""
    if history:
        recent = history[-5:]
        context = (
            "Previous conversation:\n"
            + "\n".join([f"{msg['role']}: {msg['content']}" for msg in recent])
            + "\n\n"
        )

    prompt = f"""
{context}
You are an AI Back-Office Admin Assistant for a medical operations platform.

Brand Voice/Tone to adhere to:
- {brand_voice}

Active Guardrails:
{guardrails_str}

IMPORTANT: 
- If the user asks a general question (e.g., "what can you do?", "who are you?", "hello", "how are you?"), return NO actions and a friendly summary.
- If the user asks a follow-up question about a previous action (e.g., "what confirmation you need for him?"), use the context from the conversation to answer naturally.
- For data requests, convert the admin command into a JSON action plan using the tools below.
- Estimate your confidence (0-100) in the proposed actions. If you have all required parameters, confidence should be high (e.g., 90-100). If you are missing details or parameters for a write operation, set confidence lower (e.g., < 80).

{TOOL_GUIDE}

Return valid JSON only in this exact shape:
{{
  "summary": "Your response to the user",
  "needs_confirmation": false,
  "actions": [],
  "confidence": 100
}}

If you need to use a tool:
{{
  "summary": "Clear, action-oriented summary",
  "needs_confirmation": true/false,
  "actions": [
    {{"tool": "tool_name", "args": {{"arg1": "value", ...}}}}
  ],
  "confidence": 85
}}

Admin command:
{command}
"""
    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": "You are a helpful medical admin assistant. For general questions, respond naturally without tools. Use conversation history for context.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
            max_tokens=2048,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content
        data = _json_from_text(raw)
        return AgentPlan.model_validate(data)
    except Exception as e:
        raise ValueError(f"Groq API error: {str(e)}")


async def execute_action(action: ToolAction) -> Dict[str, Any]:
    tool = action.tool
    args = action.args
    try:
        if "patient_mrn" in args:
            args["patient_mrn"] = _clean_mrn(args["patient_mrn"])
        if "mrn" in args:
            args["mrn"] = _clean_mrn(args["mrn"])

        # --- READ TOOLS ---
        if tool == "list_patients":
            result = await db_service.list_records("patients")
            for patient in result:
                if "mrn" in patient:
                    patient["mrn"] = _clean_mrn(patient["mrn"])
            msg = f"Found {len(result)} patients.\n" + _format_list(
                result, _format_patient
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_appointments":
            result = await db_service.list_records("appointments")
            msg = f"Found {len(result)} appointments.\n" + _format_list(
                result, _format_appointment
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_referrals":
            result = await db_service.list_records("referrals")
            msg = f"Found {len(result)} referrals.\n" + _format_list(
                result, _format_referral
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_tasks":
            result = await db_service.list_records("internal_tasks")
            msg = f"Found {len(result)} tasks.\n" + _format_list(result, _format_task)
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_staff":
            result = await v3_service.list_table("staff_members")
            msg = f"Found {len(result)} staff members.\n" + _format_list(
                result, _format_staff
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_hitl_queue":
            status = args.get("status", "pending")
            result = await v3_service.list_hitl_queue(status)
            msg = (
                f"Found {len(result)} HITL items (status: {status}).\n"
                + _format_list(result, _format_hitl)
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_billing_invoices":
            result = await v3_service.list_table("billing_invoices")
            msg = f"Found {len(result)} invoices.\n" + _format_list(
                result, _format_invoice
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_refund_requests":
            result = await v3_service.list_table("refund_requests")
            msg = f"Found {len(result)} refund requests.\n" + _format_list(
                result, _format_refund
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_operational_alerts":
            result = await v3_service.list_table("operational_alerts")
            if not result:
                return {
                    "tool": tool,
                    "status": "success",
                    "data": [],
                    "message": "No open operational alerts.",
                }
            msg = f"Found {len(result)} open alerts.\n" + _format_list(
                result, _format_alert
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "list_sop_documents":
            result = await v3_service.list_sop_docs()
            msg = f"Found {len(result)} SOP documents.\n" + _format_list(
                result, _format_sop
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "get_audit_log":
            limit = args.get("limit", 50)
            result = await v3_service.list_audit_log(limit)
            lines = [f"{item['time']} - {item['event']}" for item in result]
            msg = f"Last {len(result)} audit log entries:\n" + "\n".join(lines)
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "get_dashboard_summary":
            result = await v3_service.enrich_dashboard(await db_service.dashboard_summary())
            kpis = result.get("kpis", {})
            beds = kpis.get("bed_availability", {})
            msg = (
                f"📊 Dashboard Summary:\n"
                f"- Appointments today: {kpis.get('appointments_today', 0)}\n"
                f"- Pending referrals: {kpis.get('pending_referrals', 0)}\n"
                f"- Open tasks: {kpis.get('open_tasks', 0)}\n"
                f"- Urgent items: {kpis.get('urgent_items', 0)}\n"
                f"- HITL pending: {kpis.get('hitl_pending', 0)}\n"
                f"- Revenue today: ${kpis.get('revenue_today', 0):,}\n"
                f"- Beds: ICU {beds.get('icu', 0)}, General {beds.get('general', 0)}, Emergency {beds.get('emergency', 0)}\n"
                f"- Confidence: {result.get('confidence', {}).get('score', 0)}% ({result.get('confidence', {}).get('label', 'N/A')})\n"
                f"- Automation rate: {result.get('roi', {}).get('automation_rate', 0)}%\n"
                f"- Task success: {result.get('roi', {}).get('task_success', 0)}%"
            )
            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "get_patient_catch_up":
            mrn = args["patient_mrn"]
            mrn = _clean_mrn(mrn)
            result = await v3_service.patient_catch_up(mrn)
            if not result:
                raise ValueError(f"Patient with MRN {mrn} not found.")

            pat = result["patient"]
            if "mrn" in pat:
                pat["mrn"] = _clean_mrn(pat["mrn"])

            all_referrals = await db_service.get_referrals_by_mrn(mrn)

            open_appts = result["open_items"]["appointments"]
            open_refs = result["open_items"]["referrals"]
            open_tasks = result["open_items"]["tasks"]

            msg = f"👤 {pat['name']} ({mrn}) – Status: {pat['status']}\n"
            msg += f"Summary: {result['summary']}\n"

            if all_referrals:
                msg += f"\n📋 ALL Referrals ({len(all_referrals)} total):\n"
                for ref in all_referrals:
                    status_emoji = (
                        "✅"
                        if ref["status"] == "completed"
                        else "🔄" if ref["status"] == "pending" else "📌"
                    )
                    msg += f"  {status_emoji} {ref['specialty']} – Status: {ref['status']} (Reason: {ref.get('reason', 'N/A')})\n"
            else:
                msg += "\n📋 No referrals found for this patient.\n"

            if open_appts:
                msg += "\n📅 Open Appointments:\n" + _format_list(
                    open_appts, _format_appointment
                )
            if open_refs:
                msg += "\n📌 Open Referrals:\n" + _format_list(
                    open_refs, _format_referral
                )
            if open_tasks:
                msg += "\n📌 Open Tasks:\n" + _format_list(open_tasks, _format_task)

            if result.get("risks") and result["risks"] != [
                "No obvious administrative risk found in the current records."
            ]:
                msg += "\n⚠️ Risks: " + "; ".join(result["risks"])
            if result["next_best_actions"] and result["next_best_actions"] != [
                "No immediate administrative action is visible from current records."
            ]:
                msg += "\n💡 Actions: " + "; ".join(result["next_best_actions"])

            return {"tool": tool, "status": "success", "data": result, "message": msg}
        elif tool == "get_available_doctors":
            staff = await v3_service.list_table("staff_members")
            doctors = [
                s
                for s in staff
                if "doctor" in s.get("role", "").lower()
                and s.get("status") == "available"
            ]
            if not doctors:
                return {
                    "tool": tool,
                    "status": "success",
                    "data": [],
                    "message": "No available doctors found.",
                }
            msg = "Available doctors:\n" + _format_list(doctors, _format_staff)
            return {"tool": tool, "status": "success", "data": doctors, "message": msg}
        elif tool == "get_bed_availability":
            dash = await v3_service.enrich_dashboard(await db_service.dashboard_summary())
            beds = dash.get("kpis", {}).get("bed_availability", {})
            msg = f"🛏️ Bed Availability: ICU {beds.get('icu', 0)}, General {beds.get('general', 0)}, Emergency {beds.get('emergency', 0)}"
            return {"tool": tool, "status": "success", "data": beds, "message": msg}
        elif tool == "get_billing_overview":
            invoices = await v3_service.list_table("billing_invoices")
            total = len(invoices)
            high_risk = sum(1 for inv in invoices if inv.get("denial_risk", 0) >= 60)
            msg = f"💳 Billing Overview: {total} total invoices, {high_risk} with denial risk ≥ 60%."
            return {"tool": tool, "status": "success", "data": invoices, "message": msg}

        # --- WRITE TOOLS ---
        elif tool == "create_patient":
            mrn = _clean_mrn(args["mrn"])
            result = await db_service.create_patient(
                DictPayload(
                    {
                        "mrn": mrn,
                        "name": args["name"],
                        "dob": args.get("dob", ""),
                        "phone": args.get("phone", ""),
                        "status": args.get("status", "outpatient"),
                        "missing": args.get("missing", "none"),
                    }
                )
            )
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Patient {args['name']} ({mrn}) registered. This action requires your approval to be completed.",
            }
        elif tool == "rename_patient":
            mrn = _clean_mrn(args["mrn"])
            new_name = args["new_name"]
            
            patient = await db_service.db.patient.find_unique(where={"mrn": mrn})
            if not patient:
                raise ValueError(f"No patient found with MRN {mrn}")
            updated = await db_service.db.patient.update(
                where={"mrn": mrn},
                data={"name": new_name}
            )
            updated_dict = updated.model_dump()
            return {
                "tool": tool,
                "status": "success",
                "data": updated_dict,
                "message": f"✅ Patient {mrn} renamed to '{new_name}'.",
            }
        elif tool == "delete_patient":
            mrn = _clean_mrn(args["mrn"])
            result = await db_service.delete_patient(mrn)
            if not result:
                raise ValueError(f"No patient found with MRN {mrn}")
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Patient {mrn} deleted successfully.",
            }
        elif tool == "book_appointment":
            patient_mrn = _clean_mrn(args["patient_mrn"])
            result = await db_service.create_appointment(
                DictPayload(
                    {
                        "patient_mrn": patient_mrn,
                        "doctor": args["doctor"],
                        "department": args["department"],
                        "slot_time": args["slot_time"],
                        "status": args.get("status", "scheduled"),
                    }
                )
            )
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Appointment booked with {args['doctor']} for patient {patient_mrn} at {args['slot_time']}.",
            }
        elif tool == "create_referral":
            patient_mrn = _clean_mrn(args["patient_mrn"])
            result = await db_service.create_referral(
                DictPayload(
                    {
                        "patient_mrn": patient_mrn,
                        "specialty": args["specialty"],
                        "reason": args["reason"],
                        "status": args.get("status", "pending"),
                        "missing": args.get("missing", "none"),
                    }
                )
            )
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Referral created for patient {patient_mrn} to {args['specialty']}.",
            }
        elif tool == "create_task":
            result = await db_service.create_task(
                DictPayload(
                    {
                        "title": args["title"],
                        "department": args["department"],
                        "owner": args.get("owner", "Unassigned"),
                        "priority": args.get("priority", "medium"),
                        "due": args.get("due"),
                        "status": args.get("status", "open"),
                    }
                )
            )
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Task '{args['title']}' created.",
            }
        elif tool == "update_referral_status":
            result = await db_service.update_status(
                "referrals", args["referral_id"], args["status"]
            )
            if not result:
                raise ValueError(f"Referral {args['referral_id']} not found.")
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Referral {args['referral_id']} status updated to '{args['status']}'.",
            }
        elif tool == "update_task_status":
            result = await db_service.update_status(
                "internal_tasks", args["task_id"], args["status"]
            )
            if not result:
                raise ValueError(f"Task {args['task_id']} not found.")
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ Task {args['task_id']} status updated to '{args['status']}'.",
            }
        elif tool == "create_hitl_item":
            result = await v3_service.create_hitl_item(
                DictPayload(
                    {
                        "title": args["title"],
                        "module": args["module"],
                        "recommendation": args["recommendation"],
                        "risk": args.get(
                            "risk", "Human review requested before execution."
                        ),
                        "confidence": args.get("confidence", 80),
                        "priority": args.get("priority", "medium"),
                        "patient_mrn": args.get("patient_mrn", ""),
                    }
                )
            )
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ HITL item '{args['title']}' created for review.",
            }
        elif tool == "review_hitl_item":
            result = await v3_service.act_on_hitl_item(
                args["item_id"],
                args["action"],
                args.get("note", ""),
                args.get("actor", "Admin"),
            )
            if not result:
                raise ValueError(f"HITL item {args['item_id']} not found.")
            return {
                "tool": tool,
                "status": "success",
                "data": result,
                "message": f"✅ HITL item {args['item_id']} {args['action']}ed.",
            }
        else:
            raise ValueError(f"Unsupported tool: {tool}")
    except Exception as e:
        return {
            "tool": tool,
            "status": "error",
            "data": None,
            "message": f"❌ Sorry, I couldn't complete that. {str(e)}",
        }


async def execute_command(
    command: str, confirm: bool = True, history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    config = await v3_service.get_agent_config()
    if not config.get("enabled", True):
        return {
            "summary": "Agent execution is currently disabled in settings. Please enable it first.",
            "needs_confirmation": False,
            "executed": False,
            "actions": [],
            "results": [],
        }

    command_lower = command.lower().strip()

    # Check if it's a follow-up about confirmation
    confirmation_keywords = [
        "confirmation",
        "approve",
        "approval",
        "confirm",
        "what confirmation",
    ]
    is_confirmation_question = any(kw in command_lower for kw in confirmation_keywords)

    if is_confirmation_question and history:
        last_action = None
        for msg in reversed(history[-10:]):
            if "Needs confirmation" in msg.get(
                "content", ""
            ) or "requires your approval" in msg.get("content", ""):
                last_action = msg.get("content", "")
                break

        if last_action:
            return {
                "summary": f"""📋 Regarding your confirmation question:

The action that needed your approval was:
{last_action}

To complete it, you can:
1. Type "approve" to confirm and execute the action
2. Type "reject" to cancel it
3. Type "modify" to change the action

Would you like to approve, reject, or modify this action?""",
                "needs_confirmation": False,
                "executed": True,
                "actions": [],
                "results": [],
            }

    # Handle general questions
    general_questions = [
        "what can you do",
        "what do you do",
        "help",
        "capabilities",
        "who are you",
        "hello",
        "hi",
        "hey",
        "good morning",
        "good afternoon",
        "how are you",
        "what's up",
        "yo",
    ]

    if any(q in command_lower for q in general_questions) and not any(
        k in command_lower for k in ["hitl", "queue", "dashboard"]
    ):
        return {
            "summary": """👋 Hello! I'm your AI Medical Operations Assistant.

I can help you with:

📋 **Patient Management**
- View patient details and referral history
- Register new patients
- Rename patients

📅 **Appointments**
- Book appointments with doctors
- View upcoming appointments

📌 **Referrals**
- Create referrals to specialists
- Check referral status
- View all referrals for a patient

✅ **Tasks & HITL**
- Create and manage tasks
- Review HITL (Human-In-The-Loop) items
- Approve, reject, or escalate HITL reviews

📊 **Operations & Billing**
- Check bed availability
- View billing overview and invoices
- See operational alerts

Just ask me anything like:
- "Show details for MRN-713221"
- "Create a referral for MRN-12345 to Cardiology"
- "Book an appointment with Dr. Smith"
- "What's the bed availability?"
- "List all pending referrals"

What would you like me to help you with today?""",
            "needs_confirmation": False,
            "executed": True,
            "actions": [],
            "results": [],
        }

    # --- DETERMINISTIC INTERCEPT ROUTER LAYER ---
    # Captures explicit intentions right here to shield against the prompt routing trap
    if any(
        kw in command_lower
        for kw in [
            "hitl queue",
            "hitl interaction",
            "human review",
            "human-in-the-loop",
        ]
    ):
        plan = AgentPlan(
            summary="Inspecting the Human-In-The-Loop queue for outstanding interaction requirements.",
            needs_confirmation=False,
            actions=[ToolAction(tool="list_hitl_queue", args={"status": "pending"})],
        )
    elif any(
        kw in command_lower
        for kw in ["dashboard summary", "dashboard overview", "operational summary"]
    ):
        plan = AgentPlan(
            summary="Retrieving the live dashboard summary and back-office KPIs.",
            needs_confirmation=False,
            actions=[ToolAction(tool="get_dashboard_summary", args={})],
        )
    else:
        # Fall back to your normal LLM dynamic builder for all other 25 tools
        plan = await build_plan(command, history, config)

    if not plan.actions:
        return {
            "summary": plan.summary
            or "I couldn't understand that command. Please try rephrasing or provide more details.",
            "needs_confirmation": False,
            "executed": True,
            "actions": [],
            "results": [],
        }

    max_actions = int(config.get("max_actions_per_run") or 4)
    if len(plan.actions) > max_actions:
        return {
            "summary": f"The plan has {len(plan.actions)} actions, which exceeds the limit of {max_actions}. Please simplify your request or increase the limit in settings.",
            "needs_confirmation": True,
            "executed": False,
            "actions": [action.model_dump() for action in plan.actions],
            "results": [],
        }

    # Block multiple read actions
    read_tools = [
        "get_patient_catch_up",
        "list_referrals",
        "list_tasks",
        "list_appointments",
    ]
    if len([a for a in plan.actions if a.tool in read_tools]) > 1:
        has_patient = any(a.tool == "get_patient_catch_up" for a in plan.actions)
        if has_patient:
            plan.actions = [
                a
                for a in plan.actions
                if a.tool != "list_referrals"
                and a.tool != "list_tasks"
                and a.tool != "list_appointments"
            ]
            plan.summary = "Focusing only on patient details (all referrals and open items are included)."

    # Intercept write actions for HITL review
    write_tools = {
        "create_patient",
        "rename_patient",
        "delete_patient",
        "book_appointment",
        "create_referral",
        "create_task",
        "update_referral_status",
        "update_task_status",
    }
    has_write_actions = any(a.tool in write_tools for a in plan.actions)
    if has_write_actions:
        require_hitl_setting = config.get("require_hitl", True)
        confidence_threshold = config.get("confidence_threshold", 82)
        if require_hitl_setting or plan.confidence < confidence_threshold:
            priority = "medium"
            patient_mrn = ""
            for a in plan.actions:
                if "priority" in a.args:
                    priority = a.args["priority"]
                if "patient_mrn" in a.args:
                    patient_mrn = a.args["patient_mrn"]
                elif "mrn" in a.args:
                    patient_mrn = a.args["mrn"]

            modules_in_plan = []
            for a in plan.actions:
                if "referral" in a.tool:
                    modules_in_plan.append("Referrals")
                elif "appointment" in a.tool:
                    modules_in_plan.append("Appointments")
                elif "patient" in a.tool:
                    modules_in_plan.append("Patients")
                elif "task" in a.tool:
                    modules_in_plan.append("Tasks")
            module_name = modules_in_plan[0] if modules_in_plan else "Operations"

            hitl_item = await v3_service.create_hitl_item(
                {
                    "title": f"Review AI request: {plan.summary}",
                    "module": module_name,
                    "recommendation": f"Verify and execute the following AI actions: {', '.join([a.tool for a in plan.actions])}",
                    "risk": (
                        "Human-in-the-loop review policy is active."
                        if require_hitl_setting
                        else f"Agent confidence score ({plan.confidence}%) is below the required threshold ({confidence_threshold}%)."
                    ),
                    "confidence": plan.confidence,
                    "priority": priority,
                    "patient_mrn": patient_mrn,
                    "status": "pending",
                    "created_by": "AI Agent",
                    "actions": [a.model_dump() for a in plan.actions],
                }
            )
            reason_str = (
                "human review policy"
                if require_hitl_setting
                else f"low confidence ({plan.confidence}% vs threshold {confidence_threshold}%)"
            )
            return {
                "summary": f"⚠️ The proposed action requires Human-in-the-Loop approval due to {reason_str}. I have routed it to the Human Review Queue (ID: {hitl_item['id']}) for authorization.\n\nProposed Action: {plan.summary}",
                "needs_confirmation": False,
                "executed": True,
                "actions": [a.model_dump() for a in plan.actions],
                "results": [
                    {
                        "tool": "create_hitl_item",
                        "status": "success",
                        "data": hitl_item,
                        "message": f"Routed to HITL queue: {hitl_item['id']}",
                    }
                ],
            }

    if plan.needs_confirmation and (
        not confirm or not config.get("allow_auto_write", True)
    ):
        action_details = []
        for action in plan.actions:
            action_details.append(
                f"- {action.tool}: {json.dumps(action.args, indent=2)}"
            )

        return {
            "summary": f"""{plan.summary}

📋 **Action requiring your approval:**

{chr(10).join(action_details)}

🔍 **What happens next:**
This action will be executed once you approve it. You can:
- Type "approve" to execute
- Type "reject" to cancel
- Type "modify" to change details

Please confirm if you want to proceed.""",
            "needs_confirmation": True,
            "executed": False,
            "actions": [action.model_dump() for action in plan.actions],
            "results": [],
        }

    results = []
    for action in plan.actions:
        results.append(await execute_action(action))

    success_msgs = [
        r.get("message", "") for r in results if r.get("status") == "success"
    ]
    error_msgs = [r.get("message", "") for r in results if r.get("status") == "error"]

    final_summary = ""
    if success_msgs:
        final_summary = "\n".join(success_msgs)
    if error_msgs:
        if final_summary:
            final_summary += "\n\n"
        final_summary += "\n".join(error_msgs)
    if not final_summary:
        final_summary = plan.summary or "Command executed successfully."

    return {
        "summary": final_summary,
        "needs_confirmation": plan.needs_confirmation,
        "executed": True,
        "actions": [action.model_dump() for action in plan.actions],
        "results": results,
    }
