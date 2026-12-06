from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ceo import CEOResponse
from backend.schemas.finance import FinanceResponse
from backend.schemas.gtm import GTMResponse
from backend.schemas.hiring import HiringResponse
from backend.schemas.legal import LegalResponse


class BoardroomRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: str = Field(..., min_length=1)
    ceo: CEOResponse | None = None
    finance: FinanceResponse
    hiring: HiringResponse
    gtm: GTMResponse
    legal: LegalResponse


class DebateMessage(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    agent: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1)


class BoardroomResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    status: str = Field("ok", min_length=1)
    message: str = Field("", max_length=320)
    question: str = Field(..., min_length=1)
    ceo_opinion: str = Field(..., min_length=1)
    finance_opinion: str = Field(..., min_length=1)
    marketing_opinion: str = Field(..., min_length=1)
    hiring_opinion: str = Field(..., min_length=1)
    operations_opinion: str = Field(..., min_length=1)
    growth_opinion: str = Field(..., min_length=1)
    debate: list[DebateMessage] = Field(..., min_length=1)
    consensus: str = Field(..., min_length=1)
    confidence: int = Field(..., ge=0, le=100)
    recommended_action: str = Field(..., min_length=1)
    risk_score: int = Field(..., ge=0, le=100)
    decision: str = Field(..., min_length=1)
