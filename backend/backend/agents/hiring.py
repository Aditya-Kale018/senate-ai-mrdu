from backend.agents.executive_base import ExecutiveAgent
from backend.schemas.hiring import HiringRequest, HiringResponse


class HiringAgent(ExecutiveAgent[HiringRequest, HiringResponse]):
    agent_name = "Hiring"
    prompt_file = "hiring.txt"
    response_model = HiringResponse
