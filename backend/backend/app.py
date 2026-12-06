import logging
from fastapi import FastAPI

from backend.api.ceo import router as ceo_router
from backend.config import settings


logger = logging.getLogger("senate.startup")

app = FastAPI(
    title="SenateAI Backend",
    description="AI agent layer for SenateAI.",
    version="1.0.0",
)

app.include_router(ceo_router)


@app.on_event("startup")
def log_rag_and_panel_config() -> None:
    has_gemini = bool(settings.gemini_api_key or settings.gemini_api_keys)
    has_supabase = bool(settings.supabase_url and settings.supabase_key)
    logger.info(
        "SenateAI config: embedding=%s(%dd) rag_top_k=%d panel_enabled=%s "
        "panel_max_tech=%d panel_max_domain=%d panel_concurrency=%d router_model=%s "
        "gemini_configured=%s supabase_configured=%s",
        settings.embedding_model,
        settings.embedding_dimensions,
        settings.rag_top_k,
        settings.panel_enabled,
        settings.panel_max_technical,
        settings.panel_max_domain,
        settings.panel_concurrency,
        settings.panel_router_model,
        has_gemini,
        has_supabase,
    )
