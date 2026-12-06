from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.boardroom import BoardroomResponse
from backend.schemas.founder import FounderInput


class SimulationEvent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    month: int = Field(..., ge=1, le=24)
    event: str = Field(..., min_length=1)


class DigitalTwinRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    founder: FounderInput
    boardroom: BoardroomResponse


class DigitalTwinResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    status: str = Field("ok", min_length=1)
    message: str = Field("", max_length=320)
    decision: str = Field(..., min_length=1)
    simulation: list[SimulationEvent] = Field(..., min_length=1)
    success_probability: int = Field(..., ge=0, le=100)
    risk_probability: int = Field(..., ge=0, le=100)
    expected_revenue: str = Field(..., min_length=1)
    expected_runway: str = Field(..., min_length=1)
    verdict: str = Field(..., pattern="^(GOOD_DECISION|BAD_DECISION|HIGH_RISK|STRONG_DECISION)$")
    explanation: str = Field(..., min_length=1)
