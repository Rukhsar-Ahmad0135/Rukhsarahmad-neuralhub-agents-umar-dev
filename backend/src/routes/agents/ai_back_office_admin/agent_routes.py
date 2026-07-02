from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from src.controllers.agents.ai_back_office_admin import agent_controller

router = APIRouter(prefix="/agent", tags=["AI Tool Agent"])


class AgentExecuteRequest(BaseModel):
    command: str
    confirm: bool = True
    history: Optional[List[Dict[str, str]]] = None


class AgentConfigUpdate(BaseModel):
    enabled: Optional[bool] = None
    require_hitl: Optional[bool] = None
    allow_auto_write: Optional[bool] = None
    max_actions_per_run: Optional[int] = Field(default=None, ge=1, le=12)
    confidence_threshold: Optional[int] = Field(default=None, ge=0, le=100)
    brand_voice: Optional[str] = None
    guardrails: Optional[Dict[str, Any]] = None


@router.post("/execute")
async def execute_agent_command(request: AgentExecuteRequest):
    try:
        return await agent_controller.execute_command(request.command, request.confirm, request.history)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/config")
async def get_agent_config():
    return await agent_controller.get_config()


@router.post("/config")
async def update_agent_config(payload: AgentConfigUpdate):
    return await agent_controller.update_config(payload)