from typing import Any, Dict, List, Optional
from src.services.agents.ai_back_office_admin import agent_service, v3_service


async def execute_command(
    command: str, confirm: bool, history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    """Execute an agent command."""
    return await agent_service.execute_command(command, confirm, history)


async def get_config() -> Dict[str, Any]:
    """Get current agent configuration."""
    return await v3_service.get_agent_config()


async def update_config(payload) -> Dict[str, Any]:
    """Update agent configuration."""
    return await v3_service.update_agent_config(payload)
