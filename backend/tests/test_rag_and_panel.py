import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from backend.schemas.citation import Citation
from backend.schemas.founder import FounderInput
from backend.schemas.panel import PersonaAssessment
from backend.services.panel_service import PanelService, aggregate_assessments
from backend.services.persona_service import PersonaService, VALID_NAMESPACES
from backend.services.rag_service import validate_citations


def _make_founder(
    startup_name: str = "TestCo",
    idea: str = "AI widgets",
    funding: str = "$100k",
    goal: str = "Launch MVP",
) -> FounderInput:
    return FounderInput(
        startup_name=startup_name,
        idea=idea,
        funding=funding,
        goal=goal,
        industry="SaaS",
        company_stage="Pre-seed",
        country="India",
        founder_count=2,
        startup_description=idea,
        funding_type="Bootstrapped",
        runway="12 months",
        team_size=3,
        primary_goal=goal,
        biggest_challenge="Distribution",
        timeline="6 months",
        decision_style="Data-driven",
    )


def test_persona_config_loading() -> None:
    svc = PersonaService()
    registry = svc.load()
    counts = svc.get_group_counts()
    assert counts == {"technical": 9, "domain": 9, "business": 7}
    ids = [p.id for p in registry.panel]
    assert len(ids) == len(set(ids)) == 25
    assert all(p.namespace in VALID_NAMESPACES for p in registry.panel)


def test_citation_validation_drops_unknown_ids() -> None:
    citations = [
        Citation(chunk_id="C1", source_title="Doc A", quote_or_summary="Valid"),
        Citation(chunk_id="C99", source_title="Fake", quote_or_summary="Hallucinated"),
    ]
    filtered = validate_citations(citations, {"C1", "C2"})
    assert [c.chunk_id for c in filtered] == ["C1"]
    assert validate_citations(citations, set()) == []


def test_empty_retrieval_fallback_on_executive_agent() -> None:
    from backend.agents.rag_helper import run_grounded_executive_agent
    from backend.schemas.ceo import CEOResponse

    founder = _make_founder(
        startup_name="TestCo",
        idea="AI widgets",
        funding="$100k",
        goal="Launch MVP",
    )
    mock_rag = MagicMock()
    mock_rag.retrieve_for_executive = AsyncMock(side_effect=RuntimeError("Supabase down"))

    mock_gemini = MagicMock()
    mock_gemini.build_prompt.return_value = "PROMPT"
    mock_gemini.generate_model = AsyncMock(
        return_value=CEOResponse(
            startup_summary="Summary",
            finance_task="F",
            hiring_task="H",
            gtm_task="G",
            legal_task="L",
            citations=[Citation(chunk_id="C1", source_title="X", quote_or_summary="Y")],
        )
    )

    res = asyncio.run(
        run_grounded_executive_agent(
            agent_name="CEO",
            prompt_file="ceo.txt",
            payload=founder.model_dump(),
            founder=founder,
            response_model=CEOResponse,
            gemini_service=mock_gemini,
            rag_service=mock_rag,
        )
    )
    assert res.startup_summary == "Summary"
    assert res.citations == []


def test_router_fallback_on_llm_failure() -> None:
    founder = _make_founder(
        startup_name="AgriFlow",
        idea="Cold-chain food logistics for farmers",
        funding="$200k",
        goal="Onboard 50 farms",
    )
    panel_svc = PanelService(gemini_service=MagicMock(), rag_service=MagicMock())

    with patch(
        "backend.services.panel_service.GeminiService.generate_model",
        side_effect=RuntimeError("LLM down"),
    ) as mock_gen:
        selected, _ = asyncio.run(panel_svc.route_personas(founder))

    assert mock_gen.call_count >= 1
    groups = {p.group for p in selected}
    assert groups == {"technical", "domain", "business"}
    assert len([p for p in selected if p.group == "business"]) == 7
    assert any(p.namespace == "food" for p in selected)


def test_aggregator_maths() -> None:
    assessments = [
        PersonaAssessment(
            persona_id="p1",
            name="A",
            role="R1",
            group="technical",
            signature_question_answer="Ans",
            score=8,
            verdict="support",
            top_reasons=["r1", "r2", "r3"],
            top_risks=["High infra cost", "Data quality"],
            would_change_mind_if="Evidence",
        ),
        PersonaAssessment(
            persona_id="p2",
            name="B",
            role="R2",
            group="business",
            signature_question_answer="Ans",
            score=4,
            verdict="oppose",
            top_reasons=["r1", "r2", "r3"],
            top_risks=["High infra cost", "Weak moat"],
            would_change_mind_if="Evidence",
        ),
        PersonaAssessment(
            persona_id="p3",
            name="C",
            role="R3",
            group="domain",
            signature_question_answer="Ans",
            score=10,
            verdict="support",
            top_reasons=["r1", "r2", "r3"],
            top_risks=["Regulatory delay", "Long sales cycle"],
            would_change_mind_if="Evidence",
        ),
        PersonaAssessment(
            persona_id="p4",
            name="D",
            role="R4",
            group="business",
            signature_question_answer="Ans",
            score=2,
            verdict="oppose",
            top_reasons=["r1", "r2", "r3"],
            top_risks=["High infra cost", "Churn"],
            would_change_mind_if="Evidence",
        ),
    ]
    metrics = aggregate_assessments(assessments)
    assert metrics["overall_score"] == 6.0
    assert metrics["group_scores"] == {"technical": 8.0, "business": 3.0, "domain": 10.0}
    assert metrics["verdict_distribution"] == {"support": 2, "conditional": 0, "oppose": 2}
    assert metrics["top_risks"][0] == "High infra cost"
    assert len(metrics["most_divided_topics"]) == 3


def test_panel_failure_does_not_break_report() -> None:
    from backend.schemas.boardroom import BoardroomResponse, DebateMessage
    from backend.schemas.ceo import CEOResponse
    from backend.schemas.finance import FinanceResponse
    from backend.schemas.gtm import GTMResponse
    from backend.schemas.hiring import HiringResponse, HiringRole
    from backend.schemas.legal import LegalResponse
    from backend.schemas.report import ConsensusResponse
    from backend.services.report_service import ReportService

    founder = _make_founder(
        startup_name="SafeCo",
        idea="Automated B2B workflow tool",
        funding="$100k",
        goal="Grow revenue to $10k MRR",
    )

    svc = ReportService()
    svc.supabase = MagicMock()
    svc.supabase.save_startup = AsyncMock(return_value="s1")
    svc.supabase.save_report = AsyncMock(return_value=None)
    svc.ceo.run = AsyncMock(
        return_value=CEOResponse(
            startup_summary="Sum",
            finance_task="F",
            hiring_task="H",
            gtm_task="G",
            legal_task="L",
        )
    )
    svc.finance.run = AsyncMock(
        return_value=FinanceResponse(
            burn_rate="$10k",
            runway="10m",
            revenue_projection="$50k",
            risks=["Burn"],
            recommendation="Save cash",
        )
    )
    svc.hiring.run = AsyncMock(
        return_value=HiringResponse(
            roles=[HiringRole(title="Eng", priority="P0", salary="$100k")],
            recommendation="Hire 1 eng",
        )
    )
    svc.gtm.run = AsyncMock(
        return_value=GTMResponse(
            target_market="SMBs",
            channels=["Outbound"],
            budget="$5k",
            strategy="Direct",
        )
    )
    svc.legal.run = AsyncMock(
        return_value=LegalResponse(
            documents=["NDA"],
            compliance=["GDPR"],
            risks=["IP"],
        )
    )
    svc.boardroom.run = AsyncMock(
        return_value=BoardroomResponse(
            question="What is the best operating plan?",
            ceo_opinion="Focus",
            finance_opinion="Save burn",
            marketing_opinion="Direct GTM",
            hiring_opinion="Hire 1 eng",
            operations_opinion="Lean ops",
            growth_opinion="SMB wedge",
            debate=[DebateMessage(agent="Finance", message="Focus on burn")],
            consensus="Aligned",
            decision="Proceed",
            confidence=80,
            recommended_action="Execute",
            risk_score=30,
        )
    )
    svc.consensus.run = AsyncMock(return_value=ConsensusResponse(recommendation="Execute"))
    svc.panel.run_panel = AsyncMock(side_effect=RuntimeError("Panel crashed"))

    report = asyncio.run(svc.generate(founder, include_panel=True))
    assert report.executive_summary == "Sum"
    assert report.panel is None
    assert '"panel":null' in report.model_dump_json() or '"panel": null' in report.model_dump_json()
