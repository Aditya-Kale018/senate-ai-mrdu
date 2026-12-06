from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ai_content import AIContentFields
from backend.schemas.citation import Citation
from backend.schemas.founder import FounderInput


class LegalRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    founder: FounderInput
    task: str = Field(..., min_length=1)


class LegalResponse(AIContentFields):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    documents: list[str] = Field(..., min_length=1)
    compliance: list[str] = Field(..., min_length=1)
    risks: list[str] = Field(..., min_length=1)
    citations: list[Citation] = Field(default_factory=list)
