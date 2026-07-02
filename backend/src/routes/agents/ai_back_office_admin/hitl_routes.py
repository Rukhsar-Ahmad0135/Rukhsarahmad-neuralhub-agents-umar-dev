from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from src.controllers.agents.ai_back_office_admin import hitl_controller

router = APIRouter(prefix="/hitl", tags=["Human In The Loop"])


class HitlActionRequest(BaseModel):
    action: Literal["approve", "reject", "escalate"]
    note: str = ""
    actor: str = "Admin"


@router.get("/queue")
async def list_hitl_queue(status: str = "pending"):
    return await hitl_controller.list_queue(status)


@router.post("/{item_id}/action")
async def act_on_hitl_item(item_id: str, payload: HitlActionRequest):
    updated = await hitl_controller.act_on_item(item_id, payload.action, payload.note, payload.actor)
    if not updated:
        raise HTTPException(status_code=404, detail="HITL item not found")
    return updated