from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.boardroom import BoardroomResponse
from backend.schemas.finance import FinanceResponse
from backend.schemas.gtm import GTMResponse
from backend.schemas.health import HealthResponse
from backend.schemas.hiring import HiringResponse
from backend.schemas.legal import LegalResponse
from backend.schemas.panel import PanelReport


class ConsensusResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    recommendation: str = Field(..., min_length=1)


class ReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    executive_summary: str = Field(..., min_length=1)
    finance: FinanceResponse
    hiring: HiringResponse
    gtm: GTMResponse
    legal: LegalResponse
    boardroom: BoardroomResponse
    consensus: ConsensusResponse
    health: HealthResponse
    action_plan: list[str] = Field(..., min_length=1)
    panel: PanelReport | None = None

