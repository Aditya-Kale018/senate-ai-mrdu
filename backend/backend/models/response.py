from pydantic import BaseModel, Field


class FinanceAnalysis(BaseModel):
    burn_rate: str
    runway: str
    budget_plan: str
    recommendation: str
    revenue_opportunities: list[str] = Field(default_factory=list)
    funding_suggestions: list[str] = Field(default_factory=list)
    financial_risks: list[str] = Field(default_factory=list)


class HiringAnalysis(BaseModel):
    team_structure: list[str]
    priority_roles: list[str]
    timeline: str
    estimated_salaries: list[str] = Field(default_factory=list)


class GTMAnalysis(BaseModel):
    target_market: str
    customer_persona: str
    channels: list[str]
    pricing: str
    launch_plan: str
    growth_strategy: str


class LegalAnalysis(BaseModel):
    risks: list[str]
    documents: list[str]
    compliance: list[str]
    required_registrations: list[str] = Field(default_factory=list)


class OperationsAnalysis(BaseModel):
    roadmap: list[str]
    milestones: list[str]
    kpis: list[str]
    major_priorities: list[str] = Field(default_factory=list)


class RiskAnalysis(BaseModel):
    financial: str
    market: str
    execution: str
    business: str = ""


class HealthScore(BaseModel):
    finance: int = Field(..., ge=0, le=100)
    market: int = Field(..., ge=0, le=100)
    team: int = Field(..., ge=0, le=100)
    execution: int = Field(..., ge=0, le=100)
    overall: int = Field(..., ge=0, le=100)


class CEOReport(BaseModel):
    startup_summary: str
    finance: FinanceAnalysis
    hiring: HiringAnalysis
    gtm: GTMAnalysis
    legal: LegalAnalysis
    operations: OperationsAnalysis
    risk_analysis: RiskAnalysis
    overall_health_score: HealthScore
    executive_summary: str
    final_recommendation: str
