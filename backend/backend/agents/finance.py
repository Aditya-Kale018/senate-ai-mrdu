from backend.agents.rag_helper import run_grounded_executive_agent
from backend.schemas.finance import FinanceRequest, FinanceResponse
from backend.services.gemini_service import GeminiService
from backend.services.rag_service import RAGService


class FinanceAgent:
    def __init__(
        self,
        gemini_service: GeminiService,
        rag_service: RAGService | None = None,
    ) -> None:
        self.gemini_service = gemini_service
        self.rag_service = rag_service

    async def run(self, request: FinanceRequest) -> FinanceResponse:
        return await run_grounded_executive_agent(
            agent_name="Finance",
            prompt_file="finance.txt",
            payload=request.model_dump(),
            founder=request.founder,
            response_model=FinanceResponse,
            gemini_service=self.gemini_service,
            rag_service=self.rag_service,
        )
