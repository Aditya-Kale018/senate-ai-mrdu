from pydantic import BaseModel, ConfigDict, Field


class StartupProfile(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    startup_name: str = Field(..., min_length=1, max_length=120)
    industry: str = Field(..., min_length=1, max_length=120)
    problem_statement: str = Field(..., min_length=10)
    solution: str = Field(..., min_length=10)
    current_stage: str = Field(..., min_length=1, max_length=120)
    funding: str = Field(..., min_length=1, max_length=120)
    team_size: int = Field(..., ge=1, le=100000)
    target_customers: str = Field(..., min_length=1)
    business_goal: str = Field(..., min_length=1)
    challenges: str = Field(..., min_length=1)
    additional_notes: str | None = Field(default=None, max_length=4000)
