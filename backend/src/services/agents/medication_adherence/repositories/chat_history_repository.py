import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime
from sqlalchemy.orm import Session
from src.database import Base

class ChatHistory(Base):
    __tablename__ = "ChatHistory"
    
    id = Column(String, primary_key=True)
    userId = Column(String, nullable=False, index=True)
    role = Column(String, nullable=False)
    content = Column(String, nullable=False)
    createdAt = Column(DateTime, default=datetime.utcnow)

class ChatHistoryRepository:
    def __init__(self, db: Session):
        self.db = db

    def save_message(self, user_id: str, role: str, content: str) -> ChatHistory:
        message = ChatHistory(
            id=str(uuid.uuid4()),
            userId=user_id,
            role=role,
            content=content,
            createdAt=datetime.utcnow()
        )
        self.db.add(message)
        self.db.commit()
        self.db.refresh(message)
        return message

    def get_history(self, user_id: str, limit: int = 20):
        history = self.db.query(ChatHistory).filter(
            ChatHistory.userId == user_id
        ).order_by(ChatHistory.createdAt.desc()).limit(limit).all()
        
        return sorted(history, key=lambda x: x.createdAt)

    def clear_history(self, user_id: str):
        self.db.query(ChatHistory).filter(ChatHistory.userId == user_id).delete()
        self.db.commit()
