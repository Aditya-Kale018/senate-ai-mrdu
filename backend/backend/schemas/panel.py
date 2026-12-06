from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from backend.schemas.citation import Citation


VerdictType = Literal["support", "conditional", "oppose"]


class PersonaAssessment(BaseModel):
    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    persona_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    role: str = Field(..., min_length=1)
    group: Literal["technical", "domain", "business"]
    signature_question: str = Field(default="")
    signature_question_answer: str = Field(..., min_length=1)
    score: int = Field(..., ge=1, le=10)
    verdict: VerdictType
    top_reasons: list[str] = Field(..., min_length=1, max_length=3)
    top_risks: list[str] = Field(..., min_length=1, max_length=2)
    would_change_mind_if: str = Field(..., min_length=1)
    citations: list[Citation] = Field(default_factory=list)


class PersonaSelectionReason(BaseModel):
    persona_id: str
    reason: str


class PanelReport(BaseModel):
    model_config = ConfigDict(extra="ignore")

    selected_personas: list[PersonaSelectionReason] = Field(default_factory=list)
    assessments: list[PersonaAssessment] = Field(default_factory=list)
    overall_score: float = 0.0
    group_scores: dict[str, float] = Field(default_factory=dict)
    verdict_distribution: dict[str, int] = Field(default_factory=dict)
    most_divided_topics: list[str] = Field(default_factory=list)
    top_risks: list[str] = Field(default_factory=list)
    disagreement_summary: str = ""
