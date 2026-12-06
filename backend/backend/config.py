import os

from dotenv import load_dotenv


load_dotenv()


class Settings:
    gemini_api_key: str | None = os.getenv("GEMINI_API_KEY")
    gemini_api_keys: list[str] = [
        key.strip()
        for key in os.getenv("GEMINI_API_KEYS", "").split(",")
        if key.strip()
    ]
    model_name: str = os.getenv("MODEL_NAME") or os.getenv("GEMINI_MODEL") or "gemini-2.5-flash"
    embedding_model: str = os.getenv("EMBEDDING_MODEL", "gemini-embedding-001")
    embedding_dimensions: int = int(os.getenv("EMBEDDING_DIMENSIONS", "768"))
    rag_top_k: int = int(os.getenv("RAG_TOP_K", "8"))
    rag_similarity_threshold: float = float(os.getenv("RAG_SIMILARITY_THRESHOLD", "0.3"))
    personas_config_path: str = os.getenv("PERSONAS_CONFIG_PATH", "backend/config/personas.yaml")
    panel_enabled: bool = os.getenv("PANEL_ENABLED", "true").lower() in {"1", "true", "yes"}
    panel_max_technical: int = int(os.getenv("PANEL_MAX_TECHNICAL", "5"))
    panel_max_domain: int = int(os.getenv("PANEL_MAX_DOMAIN", "3"))
    panel_concurrency: int = int(os.getenv("PANEL_CONCURRENCY", "4"))
    panel_router_model: str = os.getenv("PANEL_ROUTER_MODEL", "gemini-2.5-flash")
    request_timeout: float = float(os.getenv("REQUEST_TIMEOUT", "60"))
    max_ai_retries: int = int(os.getenv("MAX_AI_RETRIES", "4"))
    supabase_url: str | None = os.getenv("SUPABASE_URL")
    supabase_key: str | None = os.getenv("SUPABASE_KEY")
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "*").split(",")
        if origin.strip()
    ]


settings = Settings()
