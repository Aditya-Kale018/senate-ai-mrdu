from backend.agents.executive_base import ExecutiveAgent
from backend.schemas.finance import FinanceRequest, FinanceResponse


class FinanceAgent(ExecutiveAgent[FinanceRequest, FinanceResponse]):
    agent_name = "Finance"
    prompt_file = "finance.txt"
    response_model = FinanceResponse
