from fastapi import FastAPI

from backend.api.ceo import router as ceo_router


app = FastAPI(
    title="SenateAI Backend",
    description="AI agent layer for SenateAI.",
    version="1.0.0",
)

app.include_router(ceo_router)
