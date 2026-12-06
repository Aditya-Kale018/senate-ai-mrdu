from pydantic import BaseModel, Field


class AIContentFields(BaseModel):
    status: str = Field("ok", min_length=1)
    message: str = Field("", max_length=320)
    score: int = Field(0, ge=0, le=100)
    risk_level: str = Field("Low", min_length=1)
    short_summary: str = Field("", max_length=120)
    medium_summary: str = Field("", max_length=320)
    full_analysis: str = Field("", max_length=2000)
    recommendations: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)
