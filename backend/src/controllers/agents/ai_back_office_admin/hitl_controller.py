from typing import Dict, Any, List
from src.services.agents.ai_back_office_admin import v3_service


async def list_queue(status: str = "pending") -> List[Dict[str, Any]]:
    """List HITL queue items."""
    return await v3_service.list_hitl_queue(status)


async def act_on_item(item_id: str, action: str, note: str = "", actor: str = "Admin") -> Dict[str, Any]:
    """Approve, reject, or escalate a HITL item."""
    return await v3_service.act_on_hitl_item(item_id, action, note, actor)