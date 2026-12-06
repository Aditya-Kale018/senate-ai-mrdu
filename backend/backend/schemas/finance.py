from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ai_content import AIContentFields
from backend.schemas.citation import Citation
from backend.schemas.founder import FounderInput


class FinanceRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    founder: FounderInput
    task: str = Field(..., min_length=1)


class FinanceResponse(AIContentFields):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    burn_rate: str = Field(..., min_length=1)
    burn_rate_local: str = Field(default="")
    burn_rate_usd: str = Field(default="")
    monthly_burn_local: str = Field(default="")
    monthly_burn_usd: str = Field(default="")
    runway: str = Field(..., min_length=1)
    revenue_projection: str = Field(..., min_length=1)
    revenue_projection_local: str = Field(default="")
    revenue_projection_usd: str = Field(default="")
    recommended_raise_local: str = Field(default="")
    recommended_raise_usd: str = Field(default="")
    risks: list[str] = Field(..., min_length=1)
    recommendation: str = Field(..., min_length=1)
    citations: list[Citation] = Field(default_factory=list)
