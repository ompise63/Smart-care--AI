"""SmartCare AI chat endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.hospital import ChatRequest, ChatResponse
from app.services.ai_service import generate_chat_reply

router = APIRouter(prefix="/api", tags=["AI Assistant"])


@router.post("/chat", response_model=ChatResponse)
async def chat_with_smartcare(payload: ChatRequest, db: Session = Depends(get_db)):
    """Send a message to SmartCare AI and receive a grounded, safety-checked reply."""
    return await generate_chat_reply(db, payload)
