from pydantic import BaseModel, ConfigDict, Field


class HealthRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    finance: int = Field(..., ge=0, le=100)
    hiring: int = Field(..., ge=0, le=100)
    market: int = Field(..., ge=0, le=100)
    legal: int = Field(..., ge=0, le=100)


class HealthResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    overall: int = Field(..., ge=0, le=100)
    finance: int = Field(..., ge=0, le=100)
    hiring: int = Field(..., ge=0, le=100)
    market: int = Field(..., ge=0, le=100)
    legal: int = Field(..., ge=0, le=100)
    health_score: int = Field(..., ge=0, le=100)
    burn_health: int = Field(..., ge=0, le=100)
    market_health: int = Field(..., ge=0, le=100)
    team_health: int = Field(..., ge=0, le=100)
    product_health: int = Field(..., ge=0, le=100)
    growth_health: int = Field(..., ge=0, le=100)
