"""SENATEAI backend entrypoint.

Supervisor runs `uvicorn server:app` from /app/backend/. This module re-exports
the FastAPI app defined in the user's backend package (source of truth).
"""
from backend.main import app  # noqa: F401
