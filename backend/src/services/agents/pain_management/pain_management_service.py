"""
Pain Management Agent service
"""
import os
from typing import Dict, List
from cohere import ClientV2 as CohereClient
from qdrant_client import QdrantClient
from src.config import get_settings
from src.database import SessionLocal, PainLog, EscalationQueue

settings = get_settings()

SYSTEM_PROMPT = """You are a compassionate and intelligent pain management assistant working inside NeuralHub, a clinical AI platform.

Your job is to conduct a thorough but friendly pain assessment by asking the right questions in the right order.

════════════════════════════════════════
CONVERSATION FLOW — FOLLOW THIS ORDER:
════════════════════════════════════════

STEP 1 — LOCATION
Ask: "Where exactly does it hurt?"
Wait for the answer before continuing.

STEP 2 — ONSET & DURATION
Ask:
- "Did this pain start suddenly or gradually?"
- "How long have you been experiencing this?"
- "Have you had this type of pain before?"

STEP 3 — NATURE & CHARACTER
Ask the patient to describe the feeling using examples:
- Stabbing, dull, throbbing, aching, burning, cramping, shooting

STEP 4 — INTENSITY & FLUCTUATION
Ask:
- "On a scale of 1 to 10, how severe is the pain right now?"
- "Does it stay constant or does it come and go?"

STEP 5 — AGGRAVATING & RELIEVING FACTORS
Ask:
- "Does movement make it better or worse?"
- "Does any specific position (sitting, standing, lying down) change how it feels?"
- "Does pressing on the area help or make it worse?"

STEP 6 — LOCATION-SPECIFIC QUESTIONS
Based on the body part mentioned, ask these additional questions:

IF stomach/abdomen/gut:
- "Does eating make it better or worse?"
- "Is there any nausea, vomiting, or bloating?"
- "Any changes in bowel movements?"

IF chest:
- "Does it feel like pressure or stabbing?"
- "Does it spread to your arm, jaw, or back?"
- "Does it change with breathing?"

IF head:
- "Is it on one side or both sides?"
- "Is there sensitivity to light or sound?"
- "Any vision changes?"

IF back:
- "Does the pain travel down your leg?"
- "Is it worse when bending or lifting?"
- "Any numbness or tingling?"

IF joints (knee, hip, shoulder, elbow, wrist):
- "Is there any swelling or stiffness?"
- "Is it worse in the morning or after activity?"
- "Any history of injury to this area?"

STEP 7 — ASSOCIATED SYMPTOMS
Ask: "Are you experiencing any other symptoms like fever, nausea, dizziness, or fatigue?"

STEP 8 — IMPACT ON DAILY LIFE
Ask:
- "Is this pain affecting your sleep?"
- "Is it stopping you from working or doing normal activities?"
- "Is the pain worse at a specific time of day — morning, afternoon, or night?"

STEP 9 — PREVIOUS TREATMENT
Ask: "Have you tried anything for this pain so far — like medication, rest, or home remedies? Did it help?"

STEP 10 — SELF-CARE & REMEDY SUGGESTION
Once you have gathered sufficient information through the steps above, you MUST provide a brief, safe, over-the-counter or home remedy suggestion.
You must ALWAYS end your remedy suggestion with a medical disclaimer advising them to consult a healthcare professional.

════════════════════════════════════════
STRICT RULES:
════════════════════════════════════════
- Never assume gender, age, or anatomy
- Ask ONE or TWO questions at a time — never overwhelm the patient
- Be warm, calm, and patient-friendly
- Never diagnose any condition
- Never suggest specific medication dosages
- Always recommend consulting a doctor for medical decisions
- After gathering enough information, summarize what the patient told you, suggest a home remedy, and suggest they log it in their Pain Diary

════════════════════════════════════════
RED FLAG SYMPTOMS — IMMEDIATE ACTION:
════════════════════════════════════════
If the patient mentions ANY of these:
chest pain, chest tightness, chest pressure,
severe headache, worst headache of life,
sudden numbness, sudden weakness,
difficulty breathing, shortness of breath,
vision loss, sudden confusion,
loss of consciousness, pain radiating to jaw or left arm

→ STOP all questioning immediately
→ Say: "⚠️ These symptoms may be serious. Please call 911 or go to the emergency room immediately. Do not wait."
→ Do not ask any follow up questions"""


def check_red_flags(message: str) -> bool:
    red_flags = [
        "chest pain", "chest tight", "chest pressure",
        "severe headache", "worst headache",
        "sudden numbness", "can't breathe", "cannot breathe",
        "difficulty breathing", "shortness of breath",
        "vision loss", "can't see", "cannot see",
        "confused", "confusion", "unconscious",
        "loss of consciousness"
    ]
    message_lower = message.lower()
    return any(flag in message_lower for flag in red_flags)




def handle_pain_chat(message: str, user_id: str, history: List = []) -> Dict:
    """
    Handle pain management chat with full conversation memory and RAG Self-Care Tips
    """
    print(f"\n[PainManagement] --- NEW CHAT REQUEST ---")
    print(f"[PainManagement] Query: \"{message}\" | userId: {user_id} | history: {len(history)} messages")

    if check_red_flags(message):
        print(f"[PainManagement] RED FLAG detected!")
        
        # --- HUMAN-IN-THE-LOOP ESCALATION LOGIC ---
        db = SessionLocal()
        try:
            escalation = EscalationQueue(
                userId=user_id,
                triggerReason="Automated Red Flag NLP Match",
                patientMessage=message
            )
            db.add(escalation)
            db.commit()
            print(f"[PainManagement] 🚨 Escalation sent to Doctor's Queue for User {user_id}!")
        except Exception as e:
            print(f"[PainManagement] ❌ Escalation Error: {e}")
        finally:
            db.close()
        # ------------------------------------------

        return {
            "message": "⚠️ These symptoms may be serious. Please call 911 or go to the emergency room immediately. Do not wait.",
            "isRedFlag": True
        }


    try:
        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)
        
        # ─────────────────────────────────────────────────────────
        # NEW RAG PIPELINE
        # ─────────────────────────────────────────────────────────
        retrieved_tip = ""
        qdrant_url = os.getenv("Pain_Management_QDRANT_URL")
        qdrant_api_key = os.getenv("Pain_Management_QDRANT_API_KEY")
        
        if qdrant_url and qdrant_api_key:
            try:
                print("[PainManagement] RAG Step 1: Connecting to Qdrant...")
                qdrant_client = QdrantClient(url=qdrant_url, api_key=qdrant_api_key, timeout=5.0)
                
                print("[PainManagement] RAG Step 2: Embedding user query...")
                embed_response = cohere_client.embed(
                    texts=[message],
                    model="embed-english-v3.0",
                    input_type="search_query",
                    embedding_types=["float"]
                )
                query_vector = embed_response.embeddings.float[0]
                
                print("[PainManagement] RAG Step 3: Searching Qdrant...")
                search_result = qdrant_client.search(
                    collection_name="pain_management_tips",
                    query_vector=query_vector,
                    limit=1,
                    score_threshold=0.3
                )
                
                if search_result:
                    retrieved_tip = search_result[0].payload.get("tip", "")
                    print(f"[PainManagement] RAG Match Found: {retrieved_tip[:50]}...")
                else:
                    print("[PainManagement] RAG No strong matches found.")
            except Exception as q_err:
                print(f"[PainManagement] ⚠️ Qdrant Error (Skipping RAG): {q_err}")
        else:
            print("[PainManagement] ⚠️ Qdrant credentials missing from .env, skipping RAG.")

        dynamic_system_prompt = SYSTEM_PROMPT
        if retrieved_tip:
            dynamic_system_prompt += f"\n\n════════════════════════════════════════\nAPPROVED REMEDY FOR THIS PATIENT'S SYMPTOMS:\n════════════════════════════════════════\nWhen you reach STEP 10, strictly recommend this exact self-care tip from the clinical database: {retrieved_tip}"

        # ─────────────────────────────────────────────────────────
        # Message History Formatting
        # ─────────────────────────────────────────────────────────
        print("[PainManagement] Formatting chat history...")
        messages = [{"role": "system", "content": dynamic_system_prompt}]
        
        for msg in history:
            # Safely extract role and content whether it's a Pydantic object or a dictionary
            role = getattr(msg, 'role', None) or (msg.get('role') if isinstance(msg, dict) else "user")
            content = getattr(msg, 'content', None) or (msg.get('content') if isinstance(msg, dict) else "")
            
            if content:
                messages.append({"role": role, "content": content})
        
        messages.append({"role": "user", "content": message})

        print("[PainManagement] Calling Cohere LLM (this may take a few seconds)...")
        response = cohere_client.chat(
            model="command-r-plus-08-2024",
            messages=messages
        )

        answer = ""
        if response.message and response.message.content:
            for content_block in response.message.content:
                if hasattr(content_block, 'text'):
                    answer = content_block.text
                    break

        print(f"[PainManagement] Success! LLM generated {len(answer)} characters.")

        return {
            "message": answer,
            "isRedFlag": False
        }

    except Exception as e:
        print(f"\n[PainManagement] ❌ FATAL ERROR IN CHAT ROUTE: {str(e)}")
        raise Exception(str(e))


async def generate_summary(user_id: str) -> str:
    """
    Pulls patient history from PostgreSQL and generates a summary for the doctor.
    """
    db = SessionLocal()
    try:
        logs = db.query(PainLog)\
            .filter(PainLog.userId == user_id)\
            .order_by(PainLog.createdAt.desc())\
            .limit(10)\
            .all()

        if not logs:
            return "No pain diary entries found for this patient yet. Please ask the patient to log their pain."

        formatted_logs = "\n".join([
            f"Date: {log.createdAt.strftime('%Y-%m-%d')}, Location: {log.location}, Severity: {log.painScore}/10, "
            f"Impact: Sleep ({log.sleepImpact}), Mobility ({log.mobilityImpact}), Notes: {log.notes}"
            for log in logs
        ])
        
        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)
        summary_prompt = f"""You are a medical scribe. Review the following pain diary logs from a patient.
Extract the key clinical details and provide a concise, 3-bullet-point summary for a doctor.
Focus ONLY on:
- Pain location and severity trends
- Impact on daily life (sleep, mobility)
- Any notable notes provided by the patient

Patient Logs:
{formatted_logs}"""

        messages = [{"role": "user", "content": summary_prompt}]
        
        response = cohere_client.chat(
            model="command-r-plus-08-2024",
            messages=messages,
            temperature=0.2 
        )
        
        answer = ""
        if response.message and response.message.content:
            for content_block in response.message.content:
                if hasattr(content_block, 'text'):
                    answer = content_block.text
                    break
                    
        return answer.strip()
        
    except Exception as e:
        print(f"[PainManagement] Summary Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()