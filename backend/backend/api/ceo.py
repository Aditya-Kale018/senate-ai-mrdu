from fastapi import APIRouter, HTTPException, status

from backend.agents.ceo_agent import CEOAgent, CEOAgentError
from backend.schemas.request import StartupAnalysisRequest
from backend.schemas.response import StartupAnalysisResponse
from backend.services.gemini_service import GeminiService, GeminiServiceError


router = APIRouter(prefix="/api/ceo", tags=["CEO Agent"])


@router.post(
    "/analyze",
    response_model=StartupAnalysisResponse,
    status_code=status.HTTP_200_OK,
)
async def analyze_startup(
    request: StartupAnalysisRequest,
) -> StartupAnalysisResponse:
    agent = CEOAgent(gemini_service=GeminiService())

    try:
        return await agent.analyze(request)
    except (CEOAgentError, GeminiServiceError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unexpected error while generating the CEO analysis.",
        ) from exc
