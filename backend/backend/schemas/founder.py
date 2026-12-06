from pydantic import BaseModel, ConfigDict, Field, model_validator


class FounderInput(BaseModel):
    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    # Redesigned founder form fields
    startup_name: str = Field(..., min_length=1, max_length=120)
    industry: str = Field(..., min_length=1, max_length=120)
    company_stage: str = Field(..., min_length=1, max_length=120)
    country: str = Field(..., min_length=1, max_length=120)
    founder_count: int = Field(..., ge=1)
    startup_description: str = Field(..., min_length=10, max_length=2000)

    funding_type: str = Field(..., min_length=1, max_length=120)
    monthly_revenue: str = Field(default="0", max_length=120)
    monthly_burn: str = Field(default="0", max_length=120)
    runway: str = Field(..., min_length=1, max_length=120)
    team_size: int = Field(..., ge=1)

    primary_goal: str = Field(..., min_length=5, max_length=1000)
    biggest_challenge: str = Field(..., min_length=5, max_length=1000)
    timeline: str = Field(..., min_length=1, max_length=120)
    decision_style: str = Field(..., min_length=1, max_length=120)
    areas_of_help: list[str] = Field(default_factory=list)

    user_type: str = Field(default="startup", pattern="^(startup|incubator|small_business)$")
    currency_context: dict = Field(default_factory=dict)

    # Compatibility fields populated via validator
    idea: str = Field(default="")
    funding: str = Field(default="")
    goal: str = Field(default="")

    # Compatibility shims for removed fields
    tagline: str = Field(default="unknown")
    personal_capital: str = Field(default="unknown")
    available_runway: str = Field(default="unknown")
    total_funding_raised: str = Field(default="unknown")
    investors: str = Field(default="unknown")
    arr: int = Field(default=0)
    customers: str = Field(default="unknown")
    cac: int = Field(default=0)
    ltv: int = Field(default=0)
    retention: str = Field(default="unknown")
    vision: str = Field(default="unknown")
    launch_timeline: str = Field(default="unknown")
    team_plan: str = Field(default="unknown")
    technical_team: int = Field(default=0)
    business_team: int = Field(default=0)
    current_hires: str = Field(default="unknown")
    planned_hires: str = Field(default="unknown")
    growth_goal: str = Field(default="unknown")
    expansion_plans: str = Field(default="unknown")

    @model_validator(mode="after")
    def populate_compat_fields(self) -> "FounderInput":
        if not self.idea:
            self.idea = self.startup_description
        if not self.funding:
            self.funding = self.funding_type
        if not self.goal:
            self.goal = self.primary_goal
        return self

