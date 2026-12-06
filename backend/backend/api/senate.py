from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
import traceback

from backend.agents.boardroom import BoardroomAgent
from backend.agents.digital_twin import DigitalTwinAgent
from backend.schemas.boardroom import BoardroomRequest, BoardroomResponse
from backend.schemas.digital_twin import DigitalTwinRequest, DigitalTwinResponse
from backend.schemas.health import HealthRequest, HealthResponse
from backend.schemas.founder import FounderInput
from backend.schemas.panel import PanelReport
from backend.schemas.report import ReportResponse

from backend.services.gemini_service import GeminiService
from backend.services.health_service import HealthService
from backend.services.panel_service import PanelService
from backend.services.report_service import ReportService
from backend.services.supabase_service import SupabaseService


router = APIRouter(tags=["Senate Operations"])


@router.post(
    "/api/boardroom",
    response_model=BoardroomResponse,
    status_code=status.HTTP_200_OK,
)
async def run_boardroom(request: BoardroomRequest) -> BoardroomResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = BoardroomAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Boardroom Agent execution failed: {exc}",
        ) from exc


@router.post(
    "/api/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
)
async def run_health(request: HealthRequest) -> HealthResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        service = HealthService()
        res = service.calculate(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Health calculation failed: {exc}",
        ) from exc


@router.post(
    "/api/report",
    response_model=ReportResponse,
    status_code=status.HTTP_200_OK,
)
async def run_report(request: FounderInput) -> ReportResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        service = ReportService()
        res = await service.generate(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Report generation failed: {exc}",
        ) from exc


@router.post(
    "/api/digital-twin",
    response_model=DigitalTwinResponse,
    status_code=status.HTTP_200_OK,
)
async def run_digital_twin(request: DigitalTwinRequest) -> DigitalTwinResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = DigitalTwinAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Digital Twin execution failed: {exc}",
        ) from exc


class PanelRequest(BaseModel):
    founder: FounderInput
    report_id: str | None = None


@router.post(
    "/api/panel",
    response_model=PanelReport,
    status_code=status.HTTP_200_OK,
)
async def run_panel(request: PanelRequest) -> PanelReport:
    try:
        panel_service = PanelService()
        panel_report = await panel_service.run_panel(request.founder)
        if request.report_id:
            await SupabaseService().save_panel_report(
                request.report_id,
                panel_report.model_dump(),
            )
        return panel_report
    except Exception as exc:
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Assessor Panel execution failed: {exc}",
        ) from exc
