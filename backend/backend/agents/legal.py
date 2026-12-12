from backend.agents.executive_base import ExecutiveAgent
from backend.schemas.legal import LegalRequest, LegalResponse


class LegalAgent(ExecutiveAgent[LegalRequest, LegalResponse]):
    agent_name = "Legal"
    prompt_file = "legal.txt"
    response_model = LegalResponse
