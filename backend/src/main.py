"""
Main FastAPI application - NeuralHub Backend
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from src.queue import enqueue_reminder_processing

from src.config import validate_env_vars, get_settings
from src.database import init_db, get_db

# Import routers
from src.routes import patient_routes
from src.routes.cloudinary import router as cloudinary_router
from src.routes.agents import medical_rag_routes
from src.routes.agents import medication_adherence_routes
from src.routes.agents.ddx_agent_routes import router as ddx_agent_router

# ─── Import your new agent routers ─────────────────────────
from src.routes.agents.ai_back_office_admin import (
    agent_routes,
    ai_routes,
    hitl_routes,
    operations_routes,
)

# Initialize Scheduler
scheduler = BackgroundScheduler()
scheduler.add_job(enqueue_reminder_processing, "interval", minutes=1)
scheduler.start()

# Validate environment variables
settings = validate_env_vars()

# Initialize FastAPI app
app = FastAPI(
    title="NeuralHub - AI Agent Platform",
    description="FastAPI backend for NeuralHub AI Agent Platform",
    version="2.0.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


# ─── Startup & Middleware ─────────────────────────────────────────────────────

from src.services.agents.ddx_agent_service import db as prisma_db
from src.services.agents.ai_back_office_admin.db_service import db as admin_db, init_db as init_admin_db
from src.services.agents.ai_back_office_admin.v3_service import init_v3_db

@app.on_event("startup")
async def startup_event():
    """Initialize database tables on startup"""
    import sys

    print(f"\n[Server] sys.path: {sys.path}")
    print(f"[Server] Python EXE: {sys.executable}")
    print(f"[Server] Python Version: {sys.version}")

    init_db()
    
    # Connect Prisma client
    print("[Server] Connecting Prisma database client...")
    await prisma_db.connect()
    
    print("[Server] Connecting Admin Prisma database client...")
    if not admin_db.is_connected():
        await admin_db.connect()

    # Seed Admin DB
    print("[Server] Seeding Admin database...")
    await init_admin_db()
    await init_v3_db()

    print("\n[Server] FastAPI server started")
    print(f"[Server] Running at http://localhost:{settings.PORT}")
    print(f"[Server] Health: http://localhost:{settings.PORT}/health")
    print(f"[Server] Docs: http://localhost:{settings.PORT}/docs\n")


@app.on_event("shutdown")
async def shutdown_event():
    """Disconnect Prisma client on shutdown"""
    if prisma_db.is_connected():
        print("[Server] Disconnecting Prisma database client...")
        await prisma_db.disconnect()

    if admin_db.is_connected():
        print("[Server] Disconnecting Admin Prisma database client...")
        await admin_db.disconnect()


@app.middleware("http")
async def log_requests(request, call_next):
    """Log all incoming requests"""
    print(f"\n[HTTP] {request.method} {request.url.path}")
    if request.query_params:
        query_dict = dict(request.query_params)
        if "userId" in query_dict:
            query_dict["userId"] = "[present]"
        print(f"[HTTP] query: {query_dict}")
    response = await call_next(request)
    return response


# ─── Core Routes ──────────────────────────────────────────────────────────────


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "NeuralHub AI Agents Platform",
        "version": "2.0.0",
        "status": "online",
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    checks = {}

    # Check database
    try:
        from src.database import SessionLocal

        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()
        checks["database"] = "ok"
    except Exception as e:
        checks["database"] = f"error: {str(e)}"

    # Check Redis
    try:
        from src.queue import redis_conn

        redis_conn.ping()
        checks["redis"] = "ok"
    except Exception as e:
        checks["redis"] = f"error: {str(e)}"

    print("[Health]", checks)
    all_ok = all(v == "ok" for v in checks.values())

    return {"status": "ok" if all_ok else "degraded", "checks": checks}


# ─── Register Routers ─────────────────────────────────────────────────────────

# Shared Cloudinary file upload routes
app.include_router(cloudinary_router)

# Patient management routes
app.include_router(patient_routes.router)

# Agent routes - Medical RAG
app.include_router(medical_rag_routes.router)

# Agent routes - Medication Adherence
app.include_router(medication_adherence_routes.router)

# ─── AI Back-Office Admin Agent ──────────────────────────────────────────────
# Using a consistent base prefix for the agent
app.include_router(agent_routes.router, prefix="/api/agents/ai-back-office-admin")
app.include_router(ai_routes.router, prefix="/api/agents/ai-back-office-admin")
app.include_router(hitl_routes.router, prefix="/api/agents/ai-back-office-admin")
app.include_router(operations_routes.router, prefix="/api/agents/ai-back-office-admin")

# Agent routes - Diagnosis Assistant
app.include_router(ddx_agent_router, prefix="/api/agents/ddx-agent")


# ─── Pain Management Agent ────────────────────────────────────────────────────
from src.routes.agents.pain_management import (
    pain_management_routes,
    pain_diary_routes,
    treatment_routes,
    clinical_summary_routes,
    trends_routes,
    medication_routes,
    escalation_routes,
)

PAIN_PREFIX = "/api/agents/pain-management"
app.include_router(pain_management_routes.router, prefix=PAIN_PREFIX)
app.include_router(pain_diary_routes.router, prefix=PAIN_PREFIX)
app.include_router(treatment_routes.router, prefix=PAIN_PREFIX)
app.include_router(clinical_summary_routes.router, prefix=PAIN_PREFIX)

# These routers already define their own prefix (/api/trends, /api/medications, /api/escalations)
app.include_router(trends_routes.router)
app.include_router(medication_routes.router)
app.include_router(escalation_routes.router)



# ─── Entry Point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("src.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
