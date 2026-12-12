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
    model_provider: str = os.getenv("MODEL_PROVIDER", "google_genai")
    model_name: str = os.getenv("MODEL_NAME") or os.getenv("GEMINI_MODEL") or "gemini-2.5-flash"
    personas_config_path: str = os.getenv("PERSONAS_CONFIG_PATH", "backend/config/personas.yaml")
    panel_enabled: bool = os.getenv("PANEL_ENABLED", "true").lower() in {"1", "true", "yes"}
    panel_max_technical: int = int(os.getenv("PANEL_MAX_TECHNICAL", "5"))
    panel_max_domain: int = int(os.getenv("PANEL_MAX_DOMAIN", "3"))
    panel_concurrency: int = int(os.getenv("PANEL_CONCURRENCY", "4"))
    panel_router_model: str = os.getenv("PANEL_ROUTER_MODEL", "gemini-2.5-flash")
    request_timeout: float = float(os.getenv("REQUEST_TIMEOUT", "60"))
    max_ai_retries: int = int(os.getenv("MAX_AI_RETRIES", "4"))
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "*").split(",")
        if origin.strip()
    ]


settings = Settings()
