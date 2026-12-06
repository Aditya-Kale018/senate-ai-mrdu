from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ai_content import AIContentFields
from backend.schemas.citation import Citation
from backend.schemas.founder import FounderInput


class GTMRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    founder: FounderInput
    task: str = Field(..., min_length=1)


class GTMResponse(AIContentFields):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    target_market: str = Field(..., min_length=1)
    channels: list[str] = Field(..., min_length=1)
    budget: str = Field(..., min_length=1)
    strategy: str = Field(..., min_length=1)
    citations: list[Citation] = Field(default_factory=list)
