"""
Trends service
"""
from datetime import datetime, timedelta
from typing import Dict
from sqlalchemy import desc
from src.database import SessionLocal, PainLog, TreatmentLog

def get_pain_history(user_id: str, days: int = 7) -> Dict:
    print(f"[TrendsService] Getting pain history for userId: {user_id}")
    db = SessionLocal()
    try:
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        logs = db.query(PainLog)\
                 .filter(PainLog.userId == user_id, PainLog.createdAt >= cutoff_date)\
                 .order_by(PainLog.createdAt.asc())\
                 .all()
        chart_data = [
            {
                "date": log.createdAt.strftime("%b %d"),
                "fullDate": log.createdAt.isoformat(),
                "painScore": log.painScore,
                "location": log.location,
                "notes": log.notes
            }
            for log in logs
        ]
        return {"userId": user_id, "timeframe": f"Last {days} days", "data": chart_data}
    except Exception as e:
        print(f"[TrendsService] Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()

def get_treatment_efficacy(user_id: str) -> Dict:
    print(f"[TrendsService] Getting treatment efficacy for userId: {user_id}")
    db = SessionLocal()
    try:
        treatments = db.query(TreatmentLog)\
                       .filter(TreatmentLog.userId == user_id)\
                       .order_by(desc(TreatmentLog.createdAt))\
                       .limit(20)\
                       .all()
        efficacy_data = [
            {
                "treatment": t.interventionType,
                "medicine": t.medicineName,
                "improvement": t.painBefore - t.painAfter if t.painBefore and t.painAfter else 0,
                "score": t.efficacyScore
            }
            for t in treatments
            if t.painBefore is not None and t.painAfter is not None
        ]
        return {"userId": user_id, "data": efficacy_data}
    except Exception as e:
        print(f"[TrendsService] Error: {str(e)}")
        raise Exception(str(e))
    finally:
        db.close()