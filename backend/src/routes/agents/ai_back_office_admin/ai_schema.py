from pydantic import BaseModel
from typing import Optional

class AIProcessRequest(BaseModel):
    type: str
    source_department: Optional[str] = None
    target_department: Optional[str] = None
    priority: str = "medium"
    deadline: Optional[str] = None
    patient_reference: Optional[str] = None
    case_id: Optional[str] = None
    visit_reference: Optional[str] = None
    assigned_owner: Optional[str] = None
    workflow_status: str = "open"
    communication_channel: Optional[str] = None
    payer_or_vendor: Optional[str] = None
    required_documents: Optional[str] = None
    text: str

class AIProcessResponse(BaseModel):
    type: str
    result: str
