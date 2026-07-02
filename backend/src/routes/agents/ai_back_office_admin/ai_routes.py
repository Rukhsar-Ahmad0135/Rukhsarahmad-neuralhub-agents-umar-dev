from fastapi import APIRouter, HTTPException
from src.routes.agents.ai_back_office_admin.ai_schema import AIProcessRequest, AIProcessResponse
from src.controllers.agents.ai_back_office_admin import ai_controller

router = APIRouter(prefix="/ai", tags=["AI Back-Office Admin Assistant"])


@router.post("/process", response_model=AIProcessResponse)
async def process_admin_workflow_text(request: AIProcessRequest):
    try:
        result = await ai_controller.process_workflow(request)
        return AIProcessResponse(type=request.type, result=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))