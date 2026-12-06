from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ai_content import AIContentFields
from backend.schemas.citation import Citation
from backend.schemas.founder import FounderInput


class HiringRole(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(..., min_length=1)
    priority: str = Field(..., min_length=1)
    salary: str = Field(..., min_length=1)


class HiringRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    founder: FounderInput
    task: str = Field(..., min_length=1)


class HiringResponse(AIContentFields):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    roles: list[HiringRole] = Field(..., min_length=1)
    recommendation: str = Field(..., min_length=1)
    citations: list[Citation] = Field(default_factory=list)
