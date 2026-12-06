from collections import Counter
from pathlib import Path
from typing import Literal

import yaml
from pydantic import BaseModel, Field, model_validator

from backend.config import settings


ExecutiveAgentName = Literal["CEO", "Finance", "Hiring", "GTM", "Legal"]
PanelGroupName = Literal["technical", "domain", "business"]

VALID_NAMESPACES: set[str] = {
    "ceo",
    "finance",
    "hiring",
    "gtm",
    "legal",
    "technical",
    "business",
    "biotech",
    "food",
    "health",
    "climate",
    "edtech",
    "logistics",
    "media",
    "urban",
    "social",
}


class ExecutiveAgentConfig(BaseModel):
    namespace: str
    retrieval_query_hints: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_namespace(self) -> "ExecutiveAgentConfig":
        if self.namespace not in VALID_NAMESPACES:
            raise ValueError(f"Invalid executive agent namespace: '{self.namespace}'")
        return self


class PanelPersonaConfig(BaseModel):
    id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    role: str = Field(..., min_length=1)
    group: PanelGroupName
    namespace: str = Field(..., min_length=1)
    voice: str = Field(..., min_length=1)
    lens: str = Field(..., min_length=1)
    signature_question: str = Field(..., min_length=1)
    wont_budge_on: str = Field(..., min_length=1)
    blind_spot: str = Field(..., min_length=1)
    watches_for: str = Field(..., min_length=1)
    retrieval_query_hints: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_namespace(self) -> "PanelPersonaConfig":
        if self.namespace not in VALID_NAMESPACES:
            raise ValueError(
                f"Persona '{self.id}' has invalid namespace '{self.namespace}'"
            )
        return self


class PersonasRegistry(BaseModel):
    shared_behaviour_rules: list[str] = Field(min_length=1)
    executive_agents: dict[ExecutiveAgentName, ExecutiveAgentConfig]
    panel: list[PanelPersonaConfig] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_registry(self) -> "PersonasRegistry":
        expected_exec = {"CEO", "Finance", "Hiring", "GTM", "Legal"}
        if set(self.executive_agents.keys()) != expected_exec:
            raise ValueError(
                f"Expected executive_agents {expected_exec}, got {set(self.executive_agents.keys())}"
            )

        ids = [p.id for p in self.panel]
        duplicates = [pid for pid, count in Counter(ids).items() if count > 1]
        if duplicates:
            raise ValueError(f"Duplicate persona ids found: {duplicates}")

        return self


class PersonaService:
    """Loads and validates executive_agents and the 25-persona Assessor Panel from YAML."""

    def __init__(self, config_path: str | Path | None = None) -> None:
        raw_path = Path(config_path or settings.personas_config_path)
        if not raw_path.is_absolute():
            raw_path = Path(__file__).resolve().parents[2] / raw_path
        self.config_path = raw_path
        self._registry: PersonasRegistry | None = None

    def load(self) -> PersonasRegistry:
        if self._registry is None:
            data = yaml.safe_load(self.config_path.read_text(encoding="utf-8"))
            self._registry = PersonasRegistry.model_validate(data)
        return self._registry

    def get_shared_behaviour_rules(self) -> list[str]:
        return list(self.load().shared_behaviour_rules)

    def get_executive_agent(self, name: ExecutiveAgentName) -> ExecutiveAgentConfig:
        return self.load().executive_agents[name]

    def get_panel_personas(self, group: PanelGroupName | None = None) -> list[PanelPersonaConfig]:
        personas = self.load().panel
        if group is None:
            return list(personas)
        return [p for p in personas if p.group == group]

    def get_persona_by_id(self, persona_id: str) -> PanelPersonaConfig | None:
        for p in self.load().panel:
            if p.id == persona_id:
                return p
        return None

    def get_group_counts(self) -> dict[str, int]:
        counts = Counter(p.group for p in self.load().panel)
        return dict(counts)
