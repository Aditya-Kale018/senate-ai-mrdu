from fastapi import APIRouter, HTTPException, status
import traceback

from backend.agents.ceo import CEOAgent
from backend.agents.combined import CombinedAgent
from backend.agents.finance import FinanceAgent
from backend.agents.hiring import HiringAgent
from backend.agents.gtm import GTMAgent
from backend.agents.legal import LegalAgent

from backend.schemas.combined import CombinedAnalysis
from backend.schemas.founder import FounderInput
from backend.schemas.ceo import CEOResponse
from backend.schemas.finance import FinanceRequest, FinanceResponse
from backend.schemas.hiring import HiringRequest, HiringResponse
from backend.schemas.gtm import GTMRequest, GTMResponse
from backend.schemas.legal import LegalRequest, LegalResponse

from backend.services.gemini_service import GeminiService


router = APIRouter(tags=["Founder Agents"])


@router.get("/api/pool/status")
async def pool_status() -> dict:
    service = GeminiService()
    return {"model": service.model_name, **service.pool.status()}


@router.post(
    "/api/analyze",
    response_model=CombinedAnalysis,
    status_code=status.HTTP_200_OK,
)
async def run_combined(request: FounderInput) -> CombinedAnalysis:
    """One-shot CEO + 4 specialists analysis (single Gemini call)."""
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = CombinedAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Combined agent execution failed: {exc}",
        ) from exc


@router.post(
    "/api/ceo",
    response_model=CEOResponse,
    status_code=status.HTTP_200_OK,
)
async def run_ceo(request: FounderInput) -> CEOResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = CEOAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"CEO Agent execution failed: {exc}",
        ) from exc


@router.post(
    "/api/finance",
    response_model=FinanceResponse,
    status_code=status.HTTP_200_OK,
)
async def run_finance(request: FinanceRequest) -> FinanceResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = FinanceAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Finance Agent execution failed: {exc}",
        ) from exc


@router.post(
    "/api/hiring",
    response_model=HiringResponse,
    status_code=status.HTTP_200_OK,
)
async def run_hiring(request: HiringRequest) -> HiringResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = HiringAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Hiring Agent execution failed: {exc}",
        ) from exc


@router.post(
    "/api/gtm",
    response_model=GTMResponse,
    status_code=status.HTTP_200_OK,
)
async def run_gtm(request: GTMRequest) -> GTMResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = GTMAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"GTM Agent execution failed: {exc}",
        ) from exc


@router.post(
    "/api/legal",
    response_model=LegalResponse,
    status_code=status.HTTP_200_OK,
)
async def run_legal(request: LegalRequest) -> LegalResponse:
    print("REQUEST")
    print(request.model_dump())
    try:
        agent = LegalAgent(GeminiService())
        res = await agent.run(request)
        print("SUCCESS")
        return res
    except Exception as exc:
        print(traceback.format_exc())
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Legal Agent execution failed: {exc}",
        ) from exc

