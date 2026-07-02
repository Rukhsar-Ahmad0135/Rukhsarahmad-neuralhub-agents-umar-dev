"""
Escalation service
"""
from typing import List
from src.database import EscalationQueue

def get_pending_escalations(db) -> List:
    print(f"[EscalationService] Getting pending escalations")
    cases = db.query(EscalationQueue)\
              .filter(EscalationQueue.status == "pending")\
              .order_by(EscalationQueue.createdAt.desc())\
              .all()
    return cases

def resolve_escalation(case_id: str, db) -> dict:
    print(f"[EscalationService] Resolving case: {case_id}")
    case = db.query(EscalationQueue)\
             .filter(EscalationQueue.id == case_id)\
             .first()
    if case:
        case.status = "resolved"
        db.commit()
        return {"message": "Case resolved successfully"}
    return {"error": "Case not found"}