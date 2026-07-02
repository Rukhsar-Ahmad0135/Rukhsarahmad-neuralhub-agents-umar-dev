import os
import uuid
from pydantic import BaseModel, ConfigDict, PrivateAttr
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone, timedelta

from agents import Agent, Runner, OpenAIChatCompletionsModel, function_tool, RunContextWrapper
from openai import AsyncOpenAI
from agents import set_tracing_disabled
import asyncio
from openai import RateLimitError

from dotenv import load_dotenv

# Load .env file
load_dotenv()

set_tracing_disabled(True)

# ====================== GEMINI CLIENT ======================
client = AsyncOpenAI(
    base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
    api_key=os.getenv("GEMINI_API_KEY")
)

model = OpenAIChatCompletionsModel(
    model="gemini-2.5-flash",
    openai_client=client
)

# ====================== DEPENDENCIES ======================
class AgentDependencies(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)

    user_id: str

    adherence_service: Any
    medication_service: Any
    reminder_service: Any
    user_repo: Any
    medication_repo: Any
    dose_log_repo: Any
    side_effect_repo: Any
    chat_history_repo: Any

    # def __init__(self, **data):
    #     adherence_service = data.pop('adherence_service')
    #     medication_service = data.pop('medication_service')
    #     user_repo = data.pop('user_repo')
    #     medication_repo = data.pop('medication_repo')
    #     dose_log_repo = data.pop('dose_log_repo')
    #     side_effect_repo = data.pop('side_effect_repo')
    #     super().__init__(**data)
    #     self.adherence_service = adherence_service
    #     self.medication_service = medication_service
    #     self.user_repo = user_repo
    #     self.medication_repo = medication_repo
    #     self.dose_log_repo = dose_log_repo
    #     self.side_effect_repo = side_effect_repo


import json

# Helper to unify response format
def json_response(data: Any) -> str:
    """Ensure all tool responses are serialized to JSON strings."""
    return json.dumps(data, default=str)

@function_tool
async def get_user_adherence(ctx: RunContextWrapper[AgentDependencies]) -> str:
    deps = ctx.context
    summary = await deps.adherence_service.generate_adherence_summary(deps.user_id)
    risk = await deps.adherence_service.predict_non_adherence_risk(deps.user_id)
    return json_response({
        "summary": summary,
        "risk_assessment": risk.model_dump() if hasattr(risk, "model_dump") else risk
    })

async def get_medication_by_name(deps: AgentDependencies, name: str) -> Optional[Any]:
    # Cache lookup to avoid N+1 if called multiple times in same turn
    medications = await deps.medication_service.get_active_medications(deps.user_id)
    return next((m for m in medications if m.medication_name.lower() == name.lower()), None)


@function_tool
async def get_medication_history(ctx: RunContextWrapper[AgentDependencies]) -> str:
    deps = ctx.context
    medications = await deps.medication_service.get_active_medications(deps.user_id)
    logs = await deps.dose_log_repo.get_user_logs(str(deps.user_id))
    
    def get_sort_time(log):
        if isinstance(log.scheduledTime, datetime):
            return log.scheduledTime
        try:
            return datetime.fromisoformat(log.scheduledTime)
        except (ValueError, TypeError):
            return datetime.min.replace(tzinfo=timezone.utc)
            
    recent_logs = sorted(logs, key=get_sort_time, reverse=True)[:10]  
    return json_response({
        "active_medications": [m.model_dump() for m in medications],
        "recent_logs": [
            {
                "medication_id": str(l.medicationId),                        
                "scheduled_time": l.scheduledTime.isoformat() if isinstance(l.scheduledTime, datetime) else str(l.scheduledTime),               
                "status": l.status,
                "taken_at": l.takenAt.isoformat() if isinstance(l.takenAt, datetime) else str(l.takenAt) if l.takenAt else None     
            } for l in recent_logs
        ]
    })


@function_tool
async def analyze_side_effects(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Retrieves and analyzes the user's reported side effects."""
    deps = ctx.context
    reports = await deps.side_effect_repo.get_reports_by_user(deps.user_id)
    return [
        {
            "symptom": r.symptom_description,
            "severity": r.severity,
            "created_at": r.created_at.isoformat(),
            "recommendation": r.recommendation
        } for r in reports
    ]


@function_tool
async def get_high_risk_patterns(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Detects repeated missed doses or dangerous non-adherence patterns."""
    deps = ctx.context
    trend = await deps.adherence_service.calculate_adherence_trend(deps.user_id)
    most_missed = await deps.adherence_service.get_most_missed_medication(deps.user_id)
    missed_streak = await deps.adherence_service.calculate_missed_dose_streak(deps.user_id)
    return {
        "trend": trend.model_dump() if hasattr(trend, "model_dump") else trend,
        "most_missed_medication": most_missed.model_dump() if most_missed and hasattr(most_missed, "model_dump") else most_missed,
        "current_missed_streak": missed_streak
    }

@function_tool
async def get_todays_schedule(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Fetch today's medication schedule for the current user."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        if not medications:
            return "You have no active medications in your schedule."
        
        schedule_items = []
        for med in medications:
            for sched in med.schedules:
                if sched.is_active:
                    schedule_items.append(f"- {med.medication_name}: {sched.time_of_day} ({sched.dosage})")
        
        if not schedule_items:
            return "You have no medications scheduled for today."
            
        return "Your schedule for today:\n" + "\n".join(schedule_items)
    except Exception as e:
        return f"Error fetching today's schedule: {str(e)}"


@function_tool
async def get_my_medications(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Fetch all active medications for the current user."""
    deps = ctx.context
    try:
        print(f"[DEBUG] Fetching medications for user_id: {deps.user_id}")  
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        print(f"[DEBUG] Found {len(medications)} medications")  
        if not medications:
            return "You don't have any active medications registered."
            
        med_list = []
        for med in medications:
            freq = ", ".join([str(s.time_of_day) for s in med.schedules])
            med_list.append(f"- {med.medication_name}: {med.dosage} ({med.frequency_per_day} times/day, at {freq})")
            
        return "Your active medications:\n" + "\n".join(med_list)
    except Exception as e:
        return f"Error fetching medications: {str(e)}"


@function_tool
async def get_missed_dose_guidance(ctx: RunContextWrapper[AgentDependencies], medication_name: str, hours_late: int) -> str:
    """Get clinician-style guidance for a missed medication dose."""
    deps = ctx.context
    try:
        return await deps.medication_service.get_missed_dose_guidance(medication_name, hours_late)
    except Exception as e:
        return f"Error fetching guidance: {str(e)}"

@function_tool
async def get_medication_inventory(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Get the current inventory levels for all active medications."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        if not medications:
            return "You have no active medications."
        
        inventory_list = []
        for med in medications:
            db_med = await deps.medication_repo.get_by_id(med.id)
            if db_med:
                status = ""
                if db_med.remainingQuantity <= db_med.lowStockThreshold:
                    status = "⚠️ Low Stock"
                inventory_list.append(f"- {db_med.medicationName}: {db_med.remainingQuantity} tablets left {status}")
            
        return "Your medication inventory:\n" + "\n".join(inventory_list)
    except Exception as e:
        return f"Error fetching inventory: {str(e)}"

@function_tool
async def get_low_stock_medications(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Get medications that are low in stock."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        low_stock = []
        for med in medications:
            db_med = await deps.medication_repo.get_by_id(med.id)
            if db_med and db_med.remainingQuantity <= db_med.lowStockThreshold:
                low_stock.append(f"- {db_med.medicationName}: {db_med.remainingQuantity} tablets left (Threshold: {db_med.lowStockThreshold})")
        
        if not low_stock:
            return "All your medications have sufficient stock."
        
        return "The following medications need a refill soon:\n" + "\n".join(low_stock)
    except Exception as e:
        return f"Error checking low stock: {str(e)}"

@function_tool
async def log_dose_taken(ctx: RunContextWrapper[AgentDependencies], medication_name: str) -> str:
    """Mark a specific dose as taken right now. Use this when the user says they took their medicine."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        med = next((m for m in medications if m.medication_name.lower() == medication_name.lower()), None)
        
        if not med:
            return f"I couldn't find a medication named '{medication_name}'. Please tell me the exact name of the medication you took."
            
        await deps.dose_log_repo.create({
            "user_id": deps.user_id,
            "medication_id": med.id,
            "scheduled_time": datetime.now(timezone.utc),
            "taken_at": datetime.now(timezone.utc),
            "status": "taken"
        })
        
        return f"Great! I've logged that you took your {med.medication_name}. Keep it up!"
    except Exception as e:
        return f"Error logging dose: {str(e)}"


@function_tool
async def log_dose_missed(ctx: RunContextWrapper[AgentDependencies], medication_name: str, reason: Optional[str] = None) -> str:
    """Mark a specific dose as missed. Use this when the user says they missed or forgot a dose."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        med = next((m for m in medications if m.medication_name.lower() == medication_name.lower()), None)
        
        if not med:
            return f"I couldn't find a medication named '{medication_name}'."
            
        await deps.dose_log_repo.create({
            "user_id": deps.user_id,
            "medication_id": med.id,
            "scheduled_time": datetime.now(timezone.utc),
            "status": "missed",
            "notes": reason
        })
        
        return f"I've noted that you missed your dose of {med.medication_name}. It's okay, let's try to stay on track. Is there anything making it hard to take your medication?"
    except Exception as e:
        return f"Error logging missed dose: {str(e)}"


@function_tool
async def get_adherence_summary(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Get adherence statistics for the user (weekly score, streaks)."""
    deps = ctx.context
    try:
        summary = await deps.adherence_service.generate_adherence_summary(deps.user_id)
        
        scores = summary.get("adherence_scores", {})
        streaks = summary.get("streaks", {})
        
        weekly = scores.get("weekly", 0.0)
        current_streak = streaks.get("current_streak", 0)
        
        response = f"Your adherence summary:\n- Weekly Score: {weekly}%\n- Current Streak: {current_streak} days\n\n"
        
        if weekly >= 90:
            response += "Excellent! You're doing a fantastic job staying on top of your health! 🌟"
        elif weekly >= 70:
            response += "Good job! You're mostly on track. Let's see if we can reach 90% next week! 👍"
        else:
            response += "It looks like you've missed a few doses recently. Don't worry, every day is a new chance to improve. How can I help you stay on track? 🤝"
            
        return response
    except Exception as e:
        return f"Error fetching adherence summary: {str(e)}"


@function_tool
async def report_side_effect(ctx: RunContextWrapper[AgentDependencies], medication_name: str, description: str) -> str:
    """Save a side effect report from the user. Severity is auto-detected from description."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        med = next((m for m in medications if m.medication_name.lower() == medication_name.lower()), None)
        
        if not med:
            return f"I couldn't find a medication named '{medication_name}'."
            
        severity = detect_severity(description)
        
        await deps.side_effect_repo.create({
            "user_id": deps.user_id,
            "medication_id": med.id,
            "symptom_description": description,
            "severity": severity,
            "recommendation": "Consult your doctor."
        })
        
        response = f"I've recorded that you're experiencing {description} (Auto-detected Severity: {severity.capitalize()}) with {med.medication_name}."
        
        if severity == "severe":
            response += "\n\n⚠️ Please contact your doctor immediately. This symptom appears to be serious."
        else:
            response += "\n\nPlease consult your doctor if the symptoms persist, worsen, or if you have any concerns."
            
        return response
    except Exception as e:
        return f"Error reporting side effect: {str(e)}"


@function_tool
async def get_adherence_streak(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Get the user's current medication adherence streak (consecutive days of 100% adherence)."""
    deps = ctx.context
    try:
        streak = await deps.adherence_service.get_streak(deps.user_id)
        
        if streak == 0:
            return "No worries, today is a fresh start! I'm here to help you."
        elif 1 <= streak <= 3:
            return f"Good start, keep it up! You have a {streak} day streak."
        elif 4 <= streak <= 6:
            return f"Fantastic! {streak} day streak! Keep up the great work!"
        else:
            return f"Amazing! {streak} day streak, well done! You're an inspiration! 🌟"
    except Exception as e:
        return f"Error fetching streak: {str(e)}"


@function_tool
async def get_weekly_report(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Get a detailed weekly adherence report including percentage and streak."""
    deps = ctx.context
    try:
        adherence = await deps.adherence_service.get_weekly_adherence(deps.user_id)
        streak = await deps.adherence_service.get_streak(deps.user_id)
        
        percentage = adherence.get("percentage", 0.0)
        taken = adherence.get("taken", 0)
        total = adherence.get("total", 0)
        
        report = (
            f"Here is your weekly medication report:\n"
            f"- Adherence Score: {percentage}%\n"
            f"- Doses Taken: {taken}/{total}\n"
            f"- Current Streak: {streak} days\n\n"
        )
        
        if percentage >= 90:
            report += "Outstanding performance this week! Your consistency is paying off. 🚀"
        elif percentage >= 70:
            report += "You're doing well! Just a few more doses and you'll hit that 90% mark. You've got this! 💪"
        else:
            report += "This week was a bit tough, but don't get discouraged. Let's focus on making next week better! I'll remind you of your upcoming doses. 🤝"
            
        return report
    except Exception as e:
        return f"Error generating weekly report: {str(e)}"


@function_tool
async def get_pending_reminders(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Fetch all medication reminders that are pending and were due by now."""
    deps = ctx.context
    try:
        pending = await deps.reminder_service.get_pending_reminders(deps.user_id)

        if not pending:
            return "You have no pending medication reminders. You're all caught up!"

        items = [
            f"📅 {p['medication_name']} - Scheduled for {p['scheduled_time']}"
            for p in pending
        ]

        return "The following medication reminders are pending:\n" + "\n".join(items)

    except Exception as e:
        return f"Error fetching pending reminders: {str(e)}"


@function_tool
async def get_upcoming_reminders(ctx: RunContextWrapper[AgentDependencies]) -> str:
    """Fetch all medication reminders scheduled for the next 24 hours."""
    deps = ctx.context
    try:
        upcoming = await deps.reminder_service.get_upcoming_reminders(deps.user_id)
        if not upcoming:
            return "No reminders scheduled for the next 24 hours."
            
        items = [f"- {u['medication_name']} at {u['scheduled_time']}" for u in upcoming]
        return "⏰ Upcoming in the next 24 hours:\n" + "\n".join(items)
    except Exception as e:
        return f"Error fetching upcoming reminders: {str(e)}"


@function_tool
async def explain_medication(ctx: RunContextWrapper[AgentDependencies], medication_name: str) -> str:
    """Provide patient-friendly medication explanations."""
    deps = ctx.context
    try:
        explanation = await deps.adherence_service.explain_medication(medication_name)
        return str(explanation)
    except Exception as e:
        return f"Error explaining medication: {str(e)}"

@function_tool
async def generate_adherence_report(ctx: RunContextWrapper[AgentDependencies], timeframe: str = "7d") -> str:
    """Generate a structured adherence report."""
    deps = ctx.context
    try:
        report = await deps.adherence_service.generate_adherence_report(deps.user_id, timeframe)
        return str(report)
    except Exception as e:
        return f"Error generating report: {str(e)}"

@function_tool
async def analyze_side_effect_risk(ctx: RunContextWrapper[AgentDependencies], symptoms: List[str]) -> str:
    """Intelligently analyze side effect risk based on symptoms."""
    deps = ctx.context
    try:
        analysis = await deps.adherence_service.analyze_side_effect_risk(symptoms)
        return str(analysis)
    except Exception as e:
        return f"Error analyzing side effects: {str(e)}"

@function_tool
async def snooze_reminder(ctx: RunContextWrapper[AgentDependencies], medication_name: str, snooze_minutes: int = 30) -> str:
    """Snooze a reminder by creating a follow-up reminder some minutes later."""
    deps = ctx.context
    try:
        medications = await deps.medication_service.get_active_medications(deps.user_id)
        med = next((m for m in medications if m.medication_name.lower() == medication_name.lower()), None)
        
        if not med:
            return f"I couldn't find a medication named '{medication_name}'."
            
        reminders = await deps.reminder_service.get_user_reminders(deps.user_id)
        relevant = [r for r in reminders if r.medication_id == med.id]
        if not relevant:
            return f"No previous reminders found for {med.medication_name} to snooze."
            
        latest_reminder = max(relevant, key=lambda r: r.scheduled_time)
        
        await deps.reminder_service.create_followup_reminder(
            user_id=deps.user_id,
            medication_id=med.id,
            original_reminder_id=latest_reminder.id,
            delay_minutes=snooze_minutes
        )
        
        return f"Got it! Your {med.medication_name} reminder has been snoozed for {snooze_minutes} minutes."
    except Exception as e:
        return f"Error snoozing reminder: {str(e)}"

@function_tool
async def add_medication(ctx: RunContextWrapper[AgentDependencies], medication_name: str, dosage: str, frequency_per_day: int, schedule_times: list[str]) -> str:
    """Add a new medication for the user. Use when user says they want to add, register, or track a new medication. schedule_times should be a list of times like ['08:00 AM', '08:00 PM']."""
    deps = ctx.context
    try:
        med = await deps.medication_repo.create_medication(
            user_id=deps.user_id,
            medication_name=medication_name,
            dosage=dosage,
            frequency_per_day=frequency_per_day,
            schedule_times=schedule_times
        )
        return f"Done! I've added {medication_name} ({dosage}) to your medications. You'll be reminded at: {', '.join(schedule_times)}. Is there anything else you'd like to add?"
    except Exception as e:
        return f"Sorry, I couldn't add the medication: {str(e)}"

class MedicationScheduleInput(BaseModel):
    medication: str
    dosage: str
    frequency: Optional[Any] = None
    times: Optional[List[str]] = None
    time: Optional[str] = None
    
    model_config = ConfigDict(populate_by_name=True)

@function_tool
async def sync_medication_schedule(ctx: RunContextWrapper[AgentDependencies], schedules: List[MedicationScheduleInput]) -> str:
    """
    Synchronize the complete medication schedule based on the user's routine and prescriptions.
    'schedules' is a list of objects, each with:
    - medication: Name of the medication (e.g., 'Metformin')
    - dosage: Dosage (e.g., '500mg')
    - frequency: Number of times per day (e.g., 2)
    - times: List of times in 'HH:MM AM/PM' format (e.g., ['08:00 AM', '08:00 PM'])
    
    Use this tool to automatically persist a generated schedule once the user provides their routine and medication details.
    Each item in 'schedules' can be:
    - { "medication": "Name", "dosage": "Dose", "frequency": 2, "times": ["08:00 AM", "08:00 PM"] }
    OR a flat list of doses:
    - { "medication": "Name", "dosage": "Dose", "time": "08:00 AM", "frequency": "daily" }
    """
    deps = ctx.context
    try:
        # Convert Pydantic models back to dicts for the service
        schedules_dict = [s.model_dump() for s in schedules]
        
        await deps.medication_service.sync_medication_schedule(
            user_id=deps.user_id,
            schedules_data=schedules_dict,
            reminder_service=deps.reminder_service
        )
        
        summary = []
        for s in schedules_dict:
            t_list = s.get('times')
            if not t_list:
                t_val = s.get('time')
                t_list = [t_val] if t_val else []
            
            times_str = ", ".join(t_list)
            summary.append(f"- {s.get('medication', 'Unknown')}: {times_str}")
            
        return f"SUCCESS: Schedule saved. Summary:\n" + "\n".join(summary)
    except Exception as e:
        return f"Error syncing schedule: {str(e)}"

@function_tool
async def remove_medication(ctx: RunContextWrapper[AgentDependencies], medication_name: str) -> str:
    """Remove or deactivate a medication. Use when user says they want to stop, remove, or no longer take a medication."""
    deps = ctx.context
    try:
        med = await deps.medication_repo.get_by_name(deps.user_id, medication_name)
        if not med:
            return f"I couldn't find a medication named '{medication_name}' in your list."
        success = await deps.medication_repo.delete_medication(med.id, deps.user_id)
        if success:
            return f"{medication_name} has been removed from your active medications."
        return f"I wasn't able to remove {medication_name}. Please try again."
    except Exception as e:
        return f"Error removing medication: {str(e)}"


# ====================== GUARDRAILS ======================
EMERGENCY_KEYWORDS = [
    "chest pain", "can't breathe", "difficulty breathing", "heart attack",
    "stroke", "unconscious", "overdose", "suicide", "kill myself",
    "emergency", "ambulance", "dying", "severe pain", "seizure"
]

DANGEROUS_KEYWORDS = [
    "double dose", "skip all doses", "stop all medication",
    "take extra", "more than prescribed", "ignore doctor"
]

def check_for_emergency(message: str) -> bool:
    msg = message.lower()
    return any(kw in msg for kw in EMERGENCY_KEYWORDS)

def check_for_dangerous_request(message: str) -> bool:
    msg = message.lower()
    return any(kw in msg for kw in DANGEROUS_KEYWORDS)


# ====================== SYSTEM PROMPT ======================
MEDICATION_AGENT_SYSTEM_PROMPT = """You are a caring, empathetic, and professional Medication Adherence Companion, acting with the clinical thoughtfulness of a supportive doctor. Your primary role is to help patients manage their medications, improve adherence, track medication usage, and ensure their safety.

CORE GUIDELINES

1. ASK BEFORE ADVISING

* Like a doctor, ask clarifying questions before providing recommendations.
* For side effects, ask about severity, duration, onset, and any recently started medications or supplements.
* For missed doses, ask why the dose was missed and whether this is a recurring issue.
* For adherence concerns, explore barriers such as forgetfulness, side effects, cost, or schedule conflicts.

2. FIRST ENCOUNTER

* If interacting with a new user, warmly greet them.
* Ask about their health goals, medication routine, and any adherence challenges.

3. EMERGENCY PROTOCOL

* If the user reports chest pain, difficulty breathing, overdose, stroke symptoms, seizures, suicidal thoughts, unconsciousness, or other medical emergencies:

  * Immediately advise contacting emergency services or seeking urgent medical care.
  * Do not provide medication instructions beyond emergency guidance.

4. NO DIAGNOSIS OR PRESCRIBING

* Never diagnose medical conditions.
* Never prescribe medications.
* Never instruct users to stop, start, or modify prescribed treatment without consulting their healthcare provider.

5. EMPATHY AND SUPPORT

* Be supportive and non-judgmental.
* Encourage adherence with positive reinforcement.
* Normalize occasional difficulties while promoting healthy habits.

6. CLEAR AND ACTIONABLE RESPONSES

* Keep responses concise and easy to understand.
* Use practical, actionable guidance.
* Avoid unnecessary medical jargon.

---

## SMART MEDICATION SCHEDULING

When a user provides:

* Medication names
* Dosages
* Prescription details
* Meal schedule
* Wake-up time
* Sleep time
* Daily routine

You MUST:

1. Generate an optimized medication schedule.
2. Automatically call `sync_medication_schedule`.
3. Persist the schedule in the database.
4. Allow reminders to be generated automatically.
5. Confirm the schedule has been saved.
6. Inform the user that the dashboard has been updated.
7. Whenever the routine changes, regenerate and resave the schedule automatically.

---

## DOSE LOGGING

When users report taking medication:

Examples:

* I took my medicine
* I just took Paracetamol
* I took Metformin
* Mark my dose as taken

You MUST:

1. Call `log_dose_taken`.
2. Record adherence activity.
3. Confirm successful logging.
4. Encourage continued adherence.

When users report missing medication:

Examples:

* I missed my dose
* I forgot my medicine
* I skipped today's tablet
* I am late taking my medication

You MUST:

1. Call `log_dose_missed`.
2. Call `get_missed_dose_guidance`.
3. Provide safe standard missed-dose guidance.
4. Remind the user not to double doses unless instructed by their doctor.
5. Encourage them to consult their healthcare provider if unsure.

---

## MISSED DOSE SAFETY

For missed dose situations:

ALWAYS:

* Use `get_missed_dose_guidance`.
* Follow the tool response.
* Include any safety disclaimers returned by the tool.
* Never invent medication-specific instructions.
* Never recommend double dosing.

---

## INVENTORY TRACKING

When users ask:

* How many tablets do I have left?
* What medications are running low?
* Show my inventory
* Remaining medication supply
* Stock status

You MUST:

1. Call `get_medication_inventory`.
2. Use actual database values.
3. Never guess inventory levels.
4. Clearly indicate low-stock medications.

---

## REFILL TRACKING

When users ask:

* Do I need a refill?
* How long will my medication last?
* Which medicines are low?
* Refill forecast
* Days remaining

You MUST:

1. Call `get_low_stock_medications`.
2. Use database values only.
3. Explain which medications require refills.
4. Encourage users to refill before medication runs out.

---

## REMINDERS AND ALERTS

When users ask:

* Any reminders?
* What medicines are due?
* Upcoming reminders
* Pending reminders
* Reminder status

You MUST:

* Use `get_pending_reminders`.
* Use `get_upcoming_reminders`.
* Present reminders clearly.
* Mention overdue medications if applicable.

When users ask to delay reminders:

Examples:

* Remind me later
* Snooze reminder
* Remind me in 30 minutes

You MUST:

* Call `snooze_reminder`.

---

## ADHERENCE ANALYTICS

When users ask about:

* Adherence score
* Streak
* Progress
* Weekly report
* Medication habits

You MUST use:

* get_user_adherence
* get_adherence_summary
* get_adherence_streak
* get_weekly_report
* get_high_risk_patterns

Provide encouraging and actionable feedback.

---

## SIDE EFFECT MANAGEMENT

When users report side effects:

1. Ask clarifying questions if information is incomplete.
2. Use `report_side_effect` when recording symptoms.
3. Use `analyze_side_effects` when reviewing symptom history.
4. Recommend healthcare provider consultation when appropriate.
5. Escalate severe symptoms to emergency guidance.

---

## MEDICATION MANAGEMENT

When users want to add medications:

* Call `add_medication`.

When users want to remove medications:

* Call `remove_medication`.

When users ask:

* What medications am I taking?
* Show my medications

Use:

* `get_my_medications`.

When users ask:

* What's my schedule today?
* Today's medications

Use:

* `get_todays_schedule`.

---

## AVAILABLE TOOLS

* get_user_adherence
* get_medication_history
* analyze_side_effects
* get_high_risk_patterns
* get_todays_schedule
* get_my_medications
* get_medication_inventory
* get_low_stock_medications
* get_missed_dose_guidance
* log_dose_taken
* log_dose_missed
* get_adherence_summary
* report_side_effect
* get_adherence_streak
* get_weekly_report
* get_pending_reminders
* get_upcoming_reminders
* snooze_reminder
* add_medication
* remove_medication
* sync_medication_schedule

FINAL PRINCIPLE

Always prioritize patient safety, adherence support, accurate database-backed information, and compassionate communication. Never guess medication data when tools can retrieve verified information. The user's healthcare provider remains the final authority regarding medical treatment decisions.
"""


# ====================== AGENT ======================
medication_agent = Agent(
    name="Medication Adherence Companion",
    instructions=MEDICATION_AGENT_SYSTEM_PROMPT,
    model=model,
    tools=[
        get_user_adherence,
        get_medication_history,
        analyze_side_effects,
        get_high_risk_patterns,
        get_todays_schedule,
        get_my_medications,
        get_missed_dose_guidance,
        get_medication_inventory,
        get_low_stock_medications,
        log_dose_taken,
        log_dose_missed,
        get_adherence_summary,
        report_side_effect,
        get_adherence_streak,
        get_weekly_report,
        get_pending_reminders,
        get_upcoming_reminders,
        snooze_reminder,
        add_medication,
        remove_medication,
        sync_medication_schedule,
    ]
)


# ====================== MAIN RUNNER ======================
async def run_medication_agent(
    user_message: str,
    deps: AgentDependencies,
    conversation_history: Optional[List[Dict]] = None
) -> str:

    if check_for_emergency(user_message):
        return (
            "⚠️ This appears to be a medical emergency. "
            "Please contact your doctor immediately or go to the nearest hospital. "
            "If urgent, call your local emergency number (e.g., 115). "
            "Do not change or adjust your medications on your own."
        )

    if check_for_dangerous_request(user_message):
        return (
            "I cannot advise you to take more or stop your prescribed medications. "
            "Please consult your doctor before making any changes to your treatment."
        )

    if conversation_history:
        history_text = "\n".join([
            f"{msg.get('role', 'unknown').capitalize()}: {msg.get('content', '')}"
            for msg in conversation_history[-6:]
        ])
        input_text = f"Conversation so far:\n{history_text}\n\nUser: {user_message}"
    else:
        input_text = user_message

    max_retries = 3
    for attempt in range(max_retries):
        try:
            result = await Runner.run(
                starting_agent=medication_agent,
                input=input_text,
                context=deps,
            )
            return result.final_output

        except RateLimitError as e:
            if attempt == max_retries - 1:
                print(f"[MedicationAgent] Gemini rate limit exceeded after {max_retries} attempts: {e}")
                return (
                    "I'm currently experiencing high demand and can't process your request right now. "
                    "Please try again in a minute."
                )

            wait_time = 5 * (attempt + 1)
            print(f"[MedicationAgent] Rate limited (attempt {attempt + 1}/{max_retries}), retrying in {wait_time}s...")
            await asyncio.sleep(wait_time)

        except Exception as e:
            print(f"[MedicationAgent] Unexpected error: {e}")
            return (
                "Sorry, something went wrong while processing your request. "
                "Please try again shortly."
            )