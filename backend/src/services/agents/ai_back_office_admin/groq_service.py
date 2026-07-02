import json
from groq import Groq
from src.config import get_settings
from src.routes.agents.ai_back_office_admin.ai_schema import AIProcessRequest

GROQ_API_KEY = get_settings().GROQ_API_KEY

client = Groq(api_key=GROQ_API_KEY)
MODEL_NAME = "llama-3.3-70b-versatile"  # same as agent service

WORKFLOW_LABELS = {
    "patient_intake": "Patient Intake / Registration",
    "appointment_scheduling": "Appointment Scheduling",
    "referral_management": "Referral Management",
    "billing_insurance": "Billing / Insurance",
    "lab_diagnostics": "Lab / Diagnostics Coordination",
    "staff_scheduling": "Doctor / Staff Scheduling",
    "inventory_supplies": "Inventory / Supplies",
    "internal_communication": "Internal Communication",
    "bed_ward_management": "Bed / Ward Management",
    "compliance_documentation": "Compliance / Documentation",
    "operational_report": "Operational Report",
}

OUTPUT_GUIDES = {
    "patient_intake": """
Focus on patient registration, demographics completeness, appointment readiness, queue status, missing intake documents, and handoff needs.
Return sections: Intake Summary, Patient/Admin Details Found, Missing Information, Required Actions, Routing Notes, Review Note.
""",
    "appointment_scheduling": """
Focus on appointment booking, rescheduling, provider availability, patient notification, queue impact, deadline, and ownership.
Return sections: Scheduling Summary, Appointment Details Found, Required Actions, Conflicts/Risks, Patient/Department Notification Draft, Review Note.
""",
    "referral_management": """
Focus on inbound/outbound referral status, specialist routing, acceptance/completion tracking, referral letter needs, missing documents, and follow-up.
Return sections: Referral Summary, Case Details Found, Reason for Referral, Required Documents, Required Actions, Routing/Follow-up Notes, Missing Information, Review Note.
""",
    "billing_insurance": """
Focus on invoice readiness, claim submission, claim status, co-pay/outstanding balance, payer details, denial/rejection risks, and documentation gaps.
Return sections: Billing/Insurance Summary, Financial/Admin Details Found, Required Documents, Required Actions, Claim/Risk Notes, Missing Information, Review Note.
""",
    "lab_diagnostics": """
Focus on lab order coordination, sample dispatch, result upload, result notification workflow, external diagnostic center coordination, and escalation only for operational urgency.
Return sections: Lab/Diagnostics Summary, Order/Result Details Found, Required Actions, Notification/Escalation Notes, Missing Information, Review Note.
""",
    "staff_scheduling": """
Focus on doctor/staff rosters, leave requests, shift coverage, on-call assignment, appointment reassignment, and locum coverage needs.
Return sections: Staff Scheduling Summary, Staff/Shift Details Found, Coverage Gaps, Required Actions, Communication Draft, Review Note.
""",
    "inventory_supplies": """
Focus on stock level, reorder threshold, expiry risk, supplier/vendor, purchase order needs, and affected department.
Return sections: Inventory Summary, Stock/Supply Details Found, Required Actions, Vendor/Purchase Notes, Risks, Review Note.
""",
    "internal_communication": """
Focus on turning messy notes into a concise internal message, memo, escalation, or interdepartmental task assignment.
Return sections: Professional Message, Message Details, Key Points, Requested Action, Missing Details, Review Note.
""",
    "bed_ward_management": """
Focus on bed availability, admissions, transfers, ward/ICU/emergency priority, discharge dependency, and operational handoff.
Return sections: Bed/Ward Summary, Admission/Transfer Details Found, Capacity/Risk Notes, Required Actions, Escalation Needed, Review Note.
""",
    "compliance_documentation": """
Focus on consent forms, document archiving, audit trail needs, access/review logs, accreditation documents, and retention/completeness checks.
Return sections: Compliance Summary, Documentation Details Found, Required Actions, Audit/Access Notes, Missing Information, Review Note.
""",
    "operational_report": """
Focus on daily/weekly operations status, completed work, pending work, blockers, escalations, department metrics, and next steps.
Return sections: Operational Summary, Completed Work, In Progress, Blockers/Risks, Escalations, Next Steps, Review Note.
""",
}

def _value(value: str | None) -> str:
    return value.strip() if isinstance(value, str) and value.strip() else "Not provided"

def _workflow_context(request: AIProcessRequest) -> str:
    workflow_label = WORKFLOW_LABELS.get(request.type, request.type)
    return f"""
Workflow Metadata:
- Workflow type: {workflow_label}
- Source department: {_value(request.source_department)}
- Target department: {_value(request.target_department)}
- Priority: {request.priority}
- Deadline: {_value(request.deadline)}
- Patient reference / MRN: {_value(request.patient_reference)}
- Case / Referral ID: {_value(request.case_id)}
- Visit / Appointment reference: {_value(request.visit_reference)}
- Assigned owner: {_value(request.assigned_owner)}
- Workflow status: {request.workflow_status}
- Communication channel: {_value(request.communication_channel)}
- Payer / Vendor / External party: {_value(request.payer_or_vendor)}
- Required documents / inputs: {_value(request.required_documents)}

Raw Notes:
{request.text}
"""

def build_prompt(request: AIProcessRequest) -> str:
    workflow_label = WORKFLOW_LABELS.get(request.type, request.type)
    output_guide = OUTPUT_GUIDES.get(request.type, OUTPUT_GUIDES["internal_communication"])
    context = _workflow_context(request)

    return f"""
You are an AI Back-Office Admin Assistant Agent for a medical operations environment.

The user is an admin, operations coordinator, referral coordinator, front-desk supervisor, billing/insurance coordinator, medical records clerk, scheduler, inventory coordinator, or hospital operations staff member.

Your job is to help non-clinical teams organize administrative workflows around patient care operations. You support patient intake, appointments, referrals, billing and insurance, lab coordination, staff scheduling, inventory, internal communication, bed/ward operations, compliance documentation, and operational reporting.

Critical safety and compliance rules:
- This is administrative support only. Do not provide diagnosis, clinical interpretation, triage advice, medication guidance, or treatment recommendations.
- Produce a human-reviewable draft. Do not imply that anything has been sent, approved, scheduled, billed, completed, or escalated unless the input explicitly says so.
- Do not invent missing names, dates, departments, patient identifiers, approvals, claim status, document status, bed status, stock counts, or deadlines.
- If information is missing, list it clearly under missing information or clarification needed.
- Preserve provided names, IDs, times, dates, departments, case IDs, payer names, vendor names, and document names exactly as written.
- Minimize sensitive details. Include only the details needed for the administrative workflow.
- Use priority, deadline, owner, channel, source department, and target department when they are provided.
- Keep the output professional, concise, operationally useful, and ready for admin review.

Current workflow: {workflow_label}

Workflow-specific instructions:
{output_guide}

{context}
"""

def generate_ai_response(request: AIProcessRequest) -> str:
    prompt = build_prompt(request)
    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {"role": "system", "content": "You are a helpful assistant for medical operations."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=2048,
        )
        return response.choices[0].message.content
    except Exception as e:
        raise Exception(f"Groq API error: {str(e)}")