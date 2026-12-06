from backend.agents.rag_helper import run_grounded_executive_agent
from backend.schemas.ceo import CEOResponse
from backend.schemas.founder import FounderInput
from backend.services.gemini_service import GeminiService
from backend.services.rag_service import RAGService


class CEOAgent:
    def __init__(
        self,
        gemini_service: GeminiService,
        rag_service: RAGService | None = None,
    ) -> None:
        self.gemini_service = gemini_service
        self.rag_service = rag_service

    async def run(self, founder: FounderInput) -> CEOResponse:
        return await run_grounded_executive_agent(
            agent_name="CEO",
            prompt_file="ceo.txt",
            payload=founder.model_dump(),
            founder=founder,
            response_model=CEOResponse,
            gemini_service=self.gemini_service,
            rag_service=self.rag_service,
        )
