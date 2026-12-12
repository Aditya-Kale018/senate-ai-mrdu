from langchain_core.runnables import Runnable, RunnableLambda, RunnableParallel

from backend.agents.ceo import CEOAgent
from backend.agents.finance import FinanceAgent
from backend.agents.gtm import GTMAgent
from backend.agents.hiring import HiringAgent
from backend.agents.legal import LegalAgent
from backend.schemas.combined import CombinedAnalysis
from backend.schemas.finance import FinanceRequest
from backend.schemas.founder import FounderInput
from backend.schemas.gtm import GTMRequest
from backend.schemas.hiring import HiringRequest
from backend.schemas.legal import LegalRequest
from backend.services.fallback_service import FallbackHeuristicEngine
from backend.services.gemini_service import GeminiService


class CombinedAgent:
    """Fault-isolated LangChain LCEL pipeline for CEO + 4 specialist analyses."""

    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini = gemini_service

    def as_runnable(self) -> Runnable[FounderInput, CombinedAnalysis]:
        ceo_agent = CEOAgent(self.gemini)
        finance_agent = FinanceAgent(self.gemini)
        hiring_agent = HiringAgent(self.gemini)
        gtm_agent = GTMAgent(self.gemini)
        legal_agent = LegalAgent(self.gemini)

        ceo_with_fallback = ceo_agent.as_runnable().with_fallbacks(
            [RunnableLambda(lambda founder: FallbackHeuristicEngine.ceo(founder.model_dump()))]
        )

        specialists_parallel = RunnableParallel(
            finance=(
                RunnableLambda(lambda state: FinanceRequest(founder=state["founder"], task=state["ceo"].finance_task))
                | finance_agent.as_runnable().with_fallbacks(
                    [RunnableLambda(lambda req: FallbackHeuristicEngine.finance(req.model_dump()))]
                )
            ),
            hiring=(
                RunnableLambda(lambda state: HiringRequest(founder=state["founder"], task=state["ceo"].hiring_task))
                | hiring_agent.as_runnable().with_fallbacks(
                    [RunnableLambda(lambda req: FallbackHeuristicEngine.hiring(req.model_dump()))]
                )
            ),
            gtm=(
                RunnableLambda(lambda state: GTMRequest(founder=state["founder"], task=state["ceo"].gtm_task))
                | gtm_agent.as_runnable().with_fallbacks(
                    [RunnableLambda(lambda req: FallbackHeuristicEngine.gtm(req.model_dump()))]
                )
            ),
            legal=(
                RunnableLambda(lambda state: LegalRequest(founder=state["founder"], task=state["ceo"].legal_task))
                | legal_agent.as_runnable().with_fallbacks(
                    [RunnableLambda(lambda req: FallbackHeuristicEngine.legal(req.model_dump()))]
                )
            ),
        )

        def _assemble(state: dict) -> CombinedAnalysis:
            ceo = state["ceo"]
            specialists = state["specialists"]
            finance = specialists["finance"]
            hiring = specialists["hiring"]
            gtm = specialists["gtm"]
            legal = specialists["legal"]
            degraded = any(
                getattr(item, "status", "ok") == "degraded"
                for item in (ceo, finance, hiring, gtm, legal)
            )
            return CombinedAnalysis.model_validate(
                {
                    "status": "degraded" if degraded else "ok",
                    "message": "AI service temporarily unavailable" if degraded else "",
                    "recommendation": "retry in a few minutes" if degraded else "",
                    "ceo": ceo.model_dump(),
                    "finance": finance.model_dump(),
                    "hiring": hiring.model_dump(),
                    "gtm": gtm.model_dump(),
                    "legal": legal.model_dump(),
                }
            )

        return (
            RunnableParallel(
                founder=RunnableLambda(lambda f: f),
                ceo=ceo_with_fallback,
            )
            | RunnableParallel(
                ceo=RunnableLambda(lambda state: state["ceo"]),
                specialists=specialists_parallel,
            )
            | RunnableLambda(_assemble)
        )

    async def run(self, founder: FounderInput) -> CombinedAnalysis:
        return await self.as_runnable().ainvoke(founder)
