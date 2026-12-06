import asyncio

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
    """Fault-isolated CEO + specialist analysis with the original response shape."""

    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini = gemini_service

    async def run(self, founder: FounderInput) -> CombinedAnalysis:
        founder_payload = founder.model_dump()
        ceo_agent = CEOAgent(self.gemini)
        finance_agent = FinanceAgent(self.gemini)
        hiring_agent = HiringAgent(self.gemini)
        gtm_agent = GTMAgent(self.gemini)
        legal_agent = LegalAgent(self.gemini)

        try:
            ceo = await ceo_agent.run(founder)
        except Exception:
            ceo = FallbackHeuristicEngine.ceo(founder_payload)

        finance_request = FinanceRequest(founder=founder, task=ceo.finance_task)
        hiring_request = HiringRequest(founder=founder, task=ceo.hiring_task)
        gtm_request = GTMRequest(founder=founder, task=ceo.gtm_task)
        legal_request = LegalRequest(founder=founder, task=ceo.legal_task)

        finance, hiring, gtm, legal = await asyncio.gather(
            finance_agent.run(finance_request),
            hiring_agent.run(hiring_request),
            gtm_agent.run(gtm_request),
            legal_agent.run(legal_request),
            return_exceptions=True,
        )
        if isinstance(finance, Exception):
            finance = FallbackHeuristicEngine.finance(finance_request.model_dump())
        if isinstance(hiring, Exception):
            hiring = FallbackHeuristicEngine.hiring(hiring_request.model_dump())
        if isinstance(gtm, Exception):
            gtm = FallbackHeuristicEngine.gtm(gtm_request.model_dump())
        if isinstance(legal, Exception):
            legal = FallbackHeuristicEngine.legal(legal_request.model_dump())

        degraded = any(getattr(item, "status", "ok") == "degraded" for item in [ceo, finance, hiring, gtm, legal])
        return CombinedAnalysis.model_validate({
            "status": "degraded" if degraded else "ok",
            "message": "AI service temporarily unavailable" if degraded else "",
            "recommendation": "retry in a few minutes" if degraded else "",
            "ceo": ceo.model_dump(),
            "finance": finance.model_dump(),
            "hiring": hiring.model_dump(),
            "gtm": gtm.model_dump(),
            "legal": legal.model_dump(),
        })
