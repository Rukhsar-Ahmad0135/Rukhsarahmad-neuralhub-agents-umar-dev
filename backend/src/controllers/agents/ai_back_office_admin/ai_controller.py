from src.routes.agents.ai_back_office_admin.ai_schema import AIProcessRequest
from src.services.agents.ai_back_office_admin import groq_service


async def process_workflow(request: AIProcessRequest) -> str:
    """Process an AI workflow request."""
    return groq_service.generate_ai_response(request)
