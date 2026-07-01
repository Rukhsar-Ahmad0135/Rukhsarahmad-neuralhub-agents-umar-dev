"""
Main FastAPI application - NeuralHub Backend
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.config import validate_env_vars, get_settings
from src.database import init_db, get_db

# Import routers
from src.routes import patient_routes
from src.routes.agents import medical_rag_routes

# Validate environment variables
settings = validate_env_vars()

# Initialize FastAPI app
app = FastAPI(
    title="NeuralHub - AI Agent Platform",
    description="FastAPI backend for NeuralHub AI Agent Platform",
    version="2.0.0"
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

@app.on_event("startup")
async def startup_event():
    """Initialize database tables on startup"""
    init_db()
    print("\n[Server] FastAPI server started")
    print(f"[Server] Running at http://localhost:{settings.PORT}")
    print(f"[Server] Health: http://localhost:{settings.PORT}/health")
    print(f"[Server] Docs: http://localhost:{settings.PORT}/docs\n")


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
        "status": "online"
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
    
    return {
        "status": "ok" if all_ok else "degraded",
        "checks": checks
    }


# ─── Register Routers ─────────────────────────────────────────────────────────

# Patient management routes
app.include_router(patient_routes.router)

# Agent routes - Medical RAG
app.include_router(medical_rag_routes.router)

# ─── Add new agents here ──────────────────────────────────────────────────────
# To add a new agent:
# 1. Create service in src/services/agents/new_agent_service.py
# 2. Create controller in src/controllers/agents/new_agent_controller.py
# 3. Create routes in src/routes/agents/new_agent_routes.py
# 4. Import and register: app.include_router(new_agent_routes.router)


# ─── Entry Point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=True
    )
