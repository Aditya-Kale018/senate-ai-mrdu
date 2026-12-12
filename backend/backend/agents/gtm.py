from backend.agents.executive_base import ExecutiveAgent
from backend.schemas.gtm import GTMRequest, GTMResponse


class GTMAgent(ExecutiveAgent[GTMRequest, GTMResponse]):
    agent_name = "GTM"
    prompt_file = "gtm.txt"
    response_model = GTMResponse
