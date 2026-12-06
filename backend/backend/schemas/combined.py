from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ceo import CEOResponse
from backend.schemas.finance import FinanceResponse
from backend.schemas.gtm import GTMResponse
from backend.schemas.hiring import HiringResponse
from backend.schemas.legal import LegalResponse


class CombinedAnalysis(BaseModel):
    """One-shot response covering CEO delegation + all four specialist analyses.
    Preserves the exact per-agent schemas already defined."""

    model_config = ConfigDict(extra="forbid")

    status: str = Field("ok", min_length=1)
    message: str = Field("", max_length=320)
    recommendation: str = Field("", max_length=1000)
    ceo: CEOResponse
    finance: FinanceResponse
    hiring: HiringResponse
    gtm: GTMResponse
    legal: LegalResponse
