from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.ai_content import AIContentFields
from backend.schemas.citation import Citation


class CEOResponse(AIContentFields):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    startup_summary: str = Field(..., min_length=1)
    finance_task: str = Field(..., min_length=1)
    hiring_task: str = Field(..., min_length=1)
    gtm_task: str = Field(..., min_length=1)
    legal_task: str = Field(..., min_length=1)
    ceo_questions: list[str] = Field(default_factory=list)
    citations: list[Citation] = Field(default_factory=list)
