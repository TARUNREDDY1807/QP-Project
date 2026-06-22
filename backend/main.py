"""
main.py
-------
FastAPI application entry point for NexusCare AI – Patient Management Module.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
from patients.router import router as patients_router

# Create all tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="NexusCare AI – Patient Management",
    description="Hospital patient monitoring and management REST API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS – allow the Vite dev server
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(patients_router, prefix="/api/v1")


@app.get("/health", tags=["system"])
def health():
    return {"status": "ok", "module": "patient-management"}
