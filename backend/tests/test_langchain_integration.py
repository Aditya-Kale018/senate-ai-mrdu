import asyncio
import json
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from langchain_core.language_models import BaseChatModel
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.prompts import ChatPromptTemplate

from backend.agents.boardroom import BoardroomAgent
from backend.agents.ceo import CEOAgent
from backend.agents.combined import CombinedAgent
from backend.agents.consensus import ConsensusEngine
from backend.agents.digital_twin import DigitalTwinAgent
from backend.main import app
from backend.schemas.boardroom import BoardroomRequest
from backend.schemas.ceo import CEOResponse
from backend.schemas.digital_twin import DigitalTwinRequest
from backend.schemas.finance import FinanceResponse
from backend.schemas.founder import FounderInput
from backend.schemas.gtm import GTMResponse
from backend.schemas.hiring import HiringResponse, HiringRole
from backend.schemas.legal import LegalResponse
from backend.schemas.report import ConsensusResponse
from backend.services.gemini_service import GeminiService


def _make_founder() -> FounderInput:
    return FounderInput(
        startup_name="NimbusAI",
        industry="Artificial Intelligence",
        company_stage="MVP",
        country="United States",
        founder_count=2,
        startup_description="AI scheduling assistant for SMBs.",
        funding_type="Pre-seed",
        monthly_revenue="$2,000",
        monthly_burn="$10,000",
        runway="12 months",
        team_size=3,
        primary_goal="Reach 100 paying customers in 6 months.",
        biggest_challenge="Customer acquisition cost.",
        timeline="6 months",
        decision_style="Co-founder",
        user_type="startup",
    )


def test_gemini_service_uses_init_chat_model_and_templates(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-api-key")
    GeminiService._CACHE.clear()
    svc = GeminiService()

    llm = svc.get_chat_model(api_key="test-api-key")
    assert isinstance(llm, BaseChatModel)

    template = svc.build_prompt_template("ceo.txt")
    assert isinstance(template, ChatPromptTemplate)
    rendered = svc.build_prompt("ceo.txt", {"startup_name": "NimbusAI"})
    assert "NimbusAI" in rendered
    assert '"startup_summary"' in rendered


def test_gemini_service_lcel_json_generation(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-api-key")
    GeminiService._CACHE.clear()
    svc = GeminiService()

    fake_llm = GenericFakeChatModel(
        messages=iter(
            [AIMessage(content=json.dumps({"recommendation": "Focus on enterprise retention."}))]
        )
    )

    with patch.object(svc, "get_chat_model", return_value=fake_llm):
        res = asyncio.run(svc.generate_model("Test prompt", ConsensusResponse, agent_name="consensus"))

    assert res.recommendation == "Focus on enterprise retention."


def test_executive_agent_runs_without_rag(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-api-key")
    GeminiService._CACHE.clear()
    svc = GeminiService()

    ceo_payload = {
        "startup_summary": "NimbusAI automates SMB scheduling.",
        "finance_task": "Plan runway.",
        "hiring_task": "Hire GTM lead.",
        "gtm_task": "Target SMBs.",
        "legal_task": "Prepare MSA.",
    }
    fake_llm = GenericFakeChatModel(
        messages=iter([AIMessage(content=json.dumps(ceo_payload))])
    )

    with patch.object(svc, "get_chat_model", return_value=fake_llm):
        res = asyncio.run(CEOAgent(svc).run(_make_founder()))

    assert res.startup_summary == "NimbusAI automates SMB scheduling."


def test_combined_agent_parallel_with_fallbacks(monkeypatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEYS", raising=False)
    GeminiService._CACHE.clear()

    svc = GeminiService()
    svc.pool.keys = []
    combined = CombinedAgent(svc)
    result = asyncio.run(combined.run(_make_founder()))

    assert result.status == "degraded"
    assert result.ceo.startup_summary
    assert result.finance.burn_rate
    assert len(result.hiring.roles) >= 1
    assert result.gtm.target_market
    assert len(result.legal.documents) >= 1


def test_boardroom_consensus_and_digital_twin_templates(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-api-key")
    GeminiService._CACHE.clear()
    svc = GeminiService()

    boardroom_payload = {
        "question": "Should we hire before Series A?",
        "ceo_opinion": "Hold hiring.",
        "finance_opinion": "Protect runway.",
        "marketing_opinion": "Invest in outbound.",
        "hiring_opinion": "Hire one AE.",
        "operations_opinion": "Automate onboarding.",
        "growth_opinion": "Focus on PLG.",
        "debate": [{"agent": "CEO Agent", "message": "Stay lean."}],
        "consensus": "Delay non-revenue hires.",
        "confidence": 82,
        "recommended_action": "Reach $20k MRR first.",
        "risk_score": 35,
        "decision": "Defer hiring until $20k MRR.",
    }
    twin_payload = {
        "decision": "Defer hiring until $20k MRR.",
        "simulation": [{"month": 1, "event": "Burn stays at $10K ($10K USD)."}],
        "success_probability": 78,
        "risk_probability": 22,
        "expected_revenue": "$25K ($25K USD)",
        "expected_runway": "14 months",
        "verdict": "GOOD_DECISION",
        "explanation": "Preserving cash extends runway.",
    }

    with patch.object(
        svc,
        "generate_json",
        new=AsyncMock(
            side_effect=[
                boardroom_payload,
                {"recommendation": "Defer hiring and focus on outbound sales."},
                twin_payload,
            ]
        ),
    ):
        boardroom_res = asyncio.run(
            BoardroomAgent(svc).run(
                BoardroomRequest(
                    question="Should we hire before Series A?",
                    ceo=CEOResponse(
                        startup_summary="Sum",
                        finance_task="F",
                        hiring_task="H",
                        gtm_task="G",
                        legal_task="L",
                    ),
                    finance=FinanceResponse(
                        burn_rate="$10K/month",
                        runway="12 months",
                        revenue_projection="$20K MRR",
                        risks=["Burn"],
                        recommendation="Protect cash",
                    ),
                    hiring=HiringResponse(
                        roles=[HiringRole(title="AE", priority="High", salary="$8K/mo")],
                        recommendation="Hire carefully",
                    ),
                    gtm=GTMResponse(
                        target_market="SMBs",
                        channels=["Outbound"],
                        budget="$2K/mo",
                        strategy="Founder-led sales",
                    ),
                    legal=LegalResponse(
                        documents=["MSA"],
                        compliance=["SOC2"],
                        risks=["IP"],
                    ),
                )
            )
        )
        consensus_res = asyncio.run(ConsensusEngine(svc).run(boardroom_res))
        twin_res = asyncio.run(
            DigitalTwinAgent(svc).run(
                DigitalTwinRequest(founder=_make_founder(), boardroom=boardroom_res)
            )
        )

    assert boardroom_res.confidence == 82
    assert consensus_res.recommendation == "Defer hiring and focus on outbound sales."
    assert twin_res.verdict == "GOOD_DECISION"


def test_fastapi_endpoints_smoke(monkeypatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEYS", raising=False)
    GeminiService._CACHE.clear()

    client = TestClient(app)

    pool_res = client.get("/api/pool/status")
    assert pool_res.status_code == 200
    assert "total_keys" in pool_res.json()

    health_res = client.post(
        "/api/health",
        json={"finance": 70, "hiring": 60, "market": 80, "legal": 90},
    )
    assert health_res.status_code == 200
    assert health_res.json()["overall"] == 75

    analyze_res = client.post("/api/analyze", json=_make_founder().model_dump())
    assert analyze_res.status_code == 200
    data = analyze_res.json()
    assert data["status"] == "degraded"
    assert "ceo" in data and "finance" in data and "legal" in data
