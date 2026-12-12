import logging

from langchain_core.runnables import RunnableLambda, RunnableParallel

from backend.agents.boardroom import BoardroomAgent
from backend.agents.ceo import CEOAgent
from backend.agents.consensus import ConsensusEngine
from backend.agents.finance import FinanceAgent
from backend.agents.gtm import GTMAgent
from backend.agents.hiring import HiringAgent
from backend.agents.legal import LegalAgent
from backend.config import settings
from backend.schemas.boardroom import BoardroomRequest
from backend.schemas.finance import FinanceRequest
from backend.schemas.founder import FounderInput
from backend.schemas.gtm import GTMRequest
from backend.schemas.health import HealthRequest
from backend.schemas.hiring import HiringRequest
from backend.schemas.legal import LegalRequest
from backend.schemas.panel import PanelReport
from backend.schemas.report import ReportResponse
from backend.services.gemini_service import GeminiService
from backend.services.health_service import HealthService
from backend.services.panel_service import PanelService


logger = logging.getLogger("senate.report")


class ReportService:
    """LangChain LCEL orchestrator for the full SenateAI executive + assessor panel report."""

    def __init__(self) -> None:
        gemini = GeminiService()
        self.ceo = CEOAgent(gemini)
        self.finance = FinanceAgent(gemini)
        self.hiring = HiringAgent(gemini)
        self.gtm = GTMAgent(gemini)
        self.legal = LegalAgent(gemini)
        self.boardroom = BoardroomAgent(gemini)
        self.consensus = ConsensusEngine(gemini)
        self.health = HealthService()
        self.panel = PanelService(gemini_service=gemini)

    async def _run_panel_safe(self, founder: FounderInput) -> PanelReport | None:
        if not settings.panel_enabled:
            return None
        try:
            return await self.panel.run_panel(founder)
        except Exception as exc:
            logger.warning("Assessor Panel failed, continuing without panel: %s", exc)
            return None

    async def generate(self, founder: FounderInput) -> ReportResponse:
        ceo_output = await self.ceo.run(founder)

        async def _run_finance(ctx: dict):
            return await self.finance.run(FinanceRequest(founder=ctx["founder"], task=ctx["ceo"].finance_task))

        async def _run_hiring(ctx: dict):
            return await self.hiring.run(HiringRequest(founder=ctx["founder"], task=ctx["ceo"].hiring_task))

        async def _run_gtm(ctx: dict):
            return await self.gtm.run(GTMRequest(founder=ctx["founder"], task=ctx["ceo"].gtm_task))

        async def _run_legal(ctx: dict):
            return await self.legal.run(LegalRequest(founder=ctx["founder"], task=ctx["ceo"].legal_task))

        specialists_chain = RunnableParallel(
            finance=RunnableLambda(_run_finance),
            hiring=RunnableLambda(_run_hiring),
            gtm=RunnableLambda(_run_gtm),
            legal=RunnableLambda(_run_legal),
        )
        specialists = await specialists_chain.ainvoke({"founder": founder, "ceo": ceo_output})

        finance = specialists["finance"]
        hiring = specialists["hiring"]
        gtm = specialists["gtm"]
        legal = specialists["legal"]

        boardroom = await self.boardroom.run(
            BoardroomRequest(
                question="What is the best operating plan for the next strategic period?",
                finance=finance,
                hiring=hiring,
                gtm=gtm,
                legal=legal,
            )
        )

        async def _run_consensus(ctx: dict):
            return await self.consensus.run(ctx["boardroom"])

        async def _run_panel(ctx: dict):
            return await self._run_panel_safe(ctx["founder"])

        def _run_health(ctx: dict):
            return self.health.calculate(
                HealthRequest(
                    finance=ctx["finance"].score,
                    hiring=ctx["hiring"].score,
                    market=ctx["gtm"].score,
                    legal=ctx["legal"].score,
                )
            )

        synthesis_chain = RunnableParallel(
            consensus=RunnableLambda(_run_consensus),
            health=RunnableLambda(_run_health),
            panel=RunnableLambda(_run_panel),
        )
        synthesis = await synthesis_chain.ainvoke(
            {
                "founder": founder,
                "boardroom": boardroom,
                "finance": finance,
                "hiring": hiring,
                "gtm": gtm,
                "legal": legal,
            }
        )

        consensus = synthesis["consensus"]
        health = synthesis["health"]
        panel_report = synthesis["panel"]

        return ReportResponse(
            executive_summary=ceo_output.startup_summary,
            finance=finance,
            hiring=hiring,
            gtm=gtm,
            legal=legal,
            boardroom=boardroom,
            consensus=consensus,
            health=health,
            action_plan=[
                finance.recommendation,
                hiring.recommendation,
                gtm.strategy,
                legal.risks[0],
                consensus.recommendation,
            ],
            panel=panel_report,
        )
