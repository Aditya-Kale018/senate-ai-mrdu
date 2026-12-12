from backend.agents.executive_base import ExecutiveAgent
from backend.schemas.ceo import CEOResponse
from backend.schemas.founder import FounderInput


class CEOAgent(ExecutiveAgent[FounderInput, CEOResponse]):
    agent_name = "CEO"
    prompt_file = "ceo.txt"
    response_model = CEOResponse
