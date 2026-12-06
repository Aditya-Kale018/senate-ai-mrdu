from backend.agents.rag_helper import run_grounded_executive_agent
from backend.schemas.gtm import GTMRequest, GTMResponse
from backend.services.gemini_service import GeminiService
from backend.services.rag_service import RAGService


class GTMAgent:
    def __init__(
        self,
        gemini_service: GeminiService,
        rag_service: RAGService | None = None,
    ) -> None:
        self.gemini_service = gemini_service
        self.rag_service = rag_service

    async def run(self, request: GTMRequest) -> GTMResponse:
        return await run_grounded_executive_agent(
            agent_name="GTM",
            prompt_file="gtm.txt",
            payload=request.model_dump(),
            founder=request.founder,
            response_model=GTMResponse,
            gemini_service=self.gemini_service,
            rag_service=self.rag_service,
        )
