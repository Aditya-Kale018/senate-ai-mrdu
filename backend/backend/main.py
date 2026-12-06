from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api import founder, senate
from backend.config import settings


app = FastAPI(
    title="SenateAI Backend",
    description="AI-powered Startup Operating System backend.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(founder.router)
app.include_router(senate.router)
