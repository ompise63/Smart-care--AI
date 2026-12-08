"""SmartCare FastAPI application entry point."""

from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database.seed import init_db_and_seed
from app.database.session import SessionLocal
from app.routes import admin, appointments, chat, hospital

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables and seed demo hospital data on startup."""
    db = SessionLocal()
    try:
        init_db_and_seed(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    description=(
        "SmartCare AI-Powered Hospital Assistant REST API. "
        "Provides hospital directory, safety-guarded AI chat, appointment requests, and protected admin management."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(hospital.router)
app.include_router(chat.router)
app.include_router(appointments.router)
app.include_router(admin.router)


@app.get("/", tags=["System"])
def root():
    """Root API status endpoint."""
    return {
        "service": settings.app_name,
        "status": "running",
        "ai_mode": "gemini" if settings.gemini_api_key.strip() else "demo",
        "docs": "/docs",
    }


@app.get("/health", tags=["System"])
def health_check():
    """Health check endpoint for monitoring."""
    return {
        "status": "healthy",
        "database": "sqlite",
        "ai_configured": bool(settings.gemini_api_key.strip()),
    }
