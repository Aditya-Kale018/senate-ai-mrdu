import asyncio
import logging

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
from backend.services.supabase_service import SupabaseService


logger = logging.getLogger("senate.report")


class ReportService:
    def __init__(self) -> None:
        gemini = GeminiService()
        self.ceo = CEOAgent(gemini)
        self.finance = FinanceAgent(gemini)
        self.hiring = HiringAgent(gemini)
        self.gtm = GTMAgent(gemini)
        self.legal = LegalAgent(gemini)
        self.boardroom = BoardroomAgent(gemini)
        self.consensus = ConsensusEngine()
        self.health = HealthService()
        self.supabase = SupabaseService()
        self.panel = PanelService(gemini_service=gemini)

    async def generate(
        self,
        founder: FounderInput,
        include_panel: bool = False,
    ) -> ReportResponse:
        startup_id = await self.supabase.save_startup(founder)
        ceo_output = await self.ceo.run(founder)

        finance_request = FinanceRequest(founder=founder, task=ceo_output.finance_task)
        hiring_request = HiringRequest(founder=founder, task=ceo_output.hiring_task)
        gtm_request = GTMRequest(founder=founder, task=ceo_output.gtm_task)
        legal_request = LegalRequest(founder=founder, task=ceo_output.legal_task)

        finance, hiring, gtm, legal = await asyncio.gather(
            self.finance.run(finance_request),
            self.hiring.run(hiring_request),
            self.gtm.run(gtm_request),
            self.legal.run(legal_request),
        )

        boardroom = await self.boardroom.run(
            BoardroomRequest(
                question="What is the best operating plan for the next strategic period?",
                finance=finance,
                hiring=hiring,
                gtm=gtm,
                legal=legal,
            )
        )
        consensus = await self.consensus.run(boardroom)
        health = self.health.calculate(
            HealthRequest(
                finance=finance.score,
                hiring=hiring.score,
                market=gtm.score,
                legal=legal.score,
            )
        )
        panel_report: PanelReport | None = None
        if include_panel and settings.panel_enabled:
            try:
                panel_report = await self.panel.run_panel(founder)
            except Exception as exc:
                logger.warning("Assessor Panel failed, continuing without panel: %s", exc)
                panel_report = None

        report = ReportResponse(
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
        await self.supabase.save_report(startup_id, report, founder.user_type)
        return report
