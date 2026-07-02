"""
Medication Adherence Companion Agent routes
"""

from fastapi import APIRouter
from pydantic import BaseModel

from src.controllers.agents import medication_adherence_controller

router = APIRouter(tags=["Medication Adherence Agent"])


class ChatRequest(BaseModel):
    message: str
    userId: str
    saveToHistory: bool = True


@router.post("/agents/medication-adherence/chat")
async def chat(request: ChatRequest):
    """
    Chat with the Medication Adherence Companion Agent.

    - Tracks medication intake and schedules
    - Reports adherence scores and streaks
    - Logs taken and missed doses
    - Reports and analyzes side effects
    - Manages medication reminders
    """

    return await medication_adherence_controller.handle_chat(
        request.message,
        request.userId,
        request.saveToHistory
    )

@router.get("/agents/medication-adherence/history")
async def get_history(userId: str):
    """Get chat history for the Medication Adherence Companion Agent."""
    return await medication_adherence_controller.handle_get_history(userId)


class AddMedicationRequest(BaseModel):
    userId: str
    medicationName: str
    dosage: str
    frequencyPerDay: int
    scheduleTimes: list[str]

class DeleteMedicationRequest(BaseModel):
    userId: str
    medicationId: str

@router.post("/agents/medication-adherence/medications")
async def add_medication(request: AddMedicationRequest):
    """Add a new medication directly via form."""
    return await medication_adherence_controller.handle_add_medication(request)

@router.delete("/agents/medication-adherence/medications")
async def delete_medication(request: DeleteMedicationRequest):
    """Deactivate a medication."""
    return await medication_adherence_controller.handle_delete_medication(request)

@router.post("/agents/medication-adherence/test-tool")
async def test_tool(tool_name: str, params: dict, userId: str):
    """Directly invoke an agent tool for testing purposes."""
    from src.controllers.agents import medication_adherence_controller
    return await medication_adherence_controller.handle_test_tool(tool_name, params, userId)

@router.get("/agents/medication-adherence/medications/low-stock")
async def get_low_stock(userId: str):
    """Get all medications that are low on stock."""
    # Assuming adherence_controller has access to service
    from src.controllers.agents import medication_adherence_controller
    return await medication_adherence_controller.handle_get_low_stock(userId)

@router.get("/agents/medication-adherence/medications/refill-status")
async def get_refill_status(userId: str):
    """Get refill status for all medications."""
    from src.controllers.agents import medication_adherence_controller
    return await medication_adherence_controller.handle_get_refill_status(userId)

@router.get("/agents/medication-adherence/medications")
async def get_medications(userId: str):
    """Get all active medications for a user."""
    return await medication_adherence_controller.handle_get_medications(userId)

"""
Medication Adherence Companion Agent routes
"""

from fastapi import APIRouter
from pydantic import BaseModel

from src.controllers.agents import medication_adherence_controller

router = APIRouter(tags=["Medication Adherence Agent"])


class ChatRequest(BaseModel):
    message: str
    userId: str
    saveToHistory: bool = True


@router.post("/agents/medication-adherence/chat")
async def chat(request: ChatRequest):
    """
    Chat with the Medication Adherence Companion Agent.

    - Tracks medication intake and schedules
    - Reports adherence scores and streaks
    - Logs taken and missed doses
    - Reports and analyzes side effects
    - Manages medication reminders
    """

    return await medication_adherence_controller.handle_chat(
        request.message,
        request.userId,
        request.saveToHistory
    )

@router.get("/agents/medication-adherence/history")
async def get_history(userId: str):
    """Get chat history for the Medication Adherence Companion Agent."""
    return await medication_adherence_controller.handle_get_history(userId)


class AddMedicationRequest(BaseModel):
    userId: str
    medicationName: str
    dosage: str
    frequencyPerDay: int
    scheduleTimes: list[str]

class DeleteMedicationRequest(BaseModel):
    userId: str
    medicationId: str

@router.post("/agents/medication-adherence/medications")
async def add_medication(request: AddMedicationRequest):
    """Add a new medication directly via form."""
    return await medication_adherence_controller.handle_add_medication(request)

@router.delete("/agents/medication-adherence/medications")
async def delete_medication(request: DeleteMedicationRequest):
    """Deactivate a medication."""
    return await medication_adherence_controller.handle_delete_medication(request)

@router.post("/agents/medication-adherence/test-tool")
async def test_tool(tool_name: str, params: dict, userId: str):
    """Directly invoke an agent tool for testing purposes."""
    from src.controllers.agents import medication_adherence_controller
    return await medication_adherence_controller.handle_test_tool(tool_name, params, userId)

@router.get("/agents/medication-adherence/medications/low-stock")
async def get_low_stock(userId: str):
    """Get all medications that are low on stock."""
    from src.controllers.agents import medication_adherence_controller
    return await medication_adherence_controller.handle_get_low_stock(userId)

@router.get("/agents/medication-adherence/medications/refill-status")
async def get_refill_status(userId: str):
    """Get refill status for all medications."""
    from src.controllers.agents import medication_adherence_controller
    return await medication_adherence_controller.handle_get_refill_status(userId)

@router.get("/agents/medication-adherence/medications")
async def get_medications(userId: str):
    """Get all active medications for a user."""
    return await medication_adherence_controller.handle_get_medications(userId)

@router.get("/agents/medication-adherence/reminders/due")
async def get_due_reminders(userId: str):
    return await medication_adherence_controller.handle_get_due_reminders(userId)

@router.get("/agents/medication-adherence/reminders/missed")
async def get_missed_reminders(userId: str):
    return await medication_adherence_controller.handle_get_missed_reminders(userId)