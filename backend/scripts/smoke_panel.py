"""Smoke test for the full SenateAI pipeline with Supabase retrieval forced empty.
Uses real Gemini if GEMINI_API_KEY / GEMINI_API_KEYS is set, otherwise runs mocked.
"""

import asyncio
from unittest.mock import AsyncMock, MagicMock

from backend.config import settings
from backend.schemas.founder import FounderInput
from backend.schemas.panel import PersonaAssessment
from backend.services.rag_service import RetrievalResult
from backend.services.report_service import ReportService


async def main() -> None:
    founder = FounderInput(
        startup_name="KisanLedger",
        idea="UPI-enabled digital ledger and invoice financing for Tier-2 agri-input retailers.",
        funding="₹1.5 Cr pre-seed",
        goal="Onboard 5,000 retailers in 6 months",
        user_type="startup",
        industry="FinTech / Agritech",
        company_stage="Pre-seed",
        country="India",
        founder_count=2,
        startup_description="UPI-enabled digital ledger and invoice financing for Tier-2 agri-input retailers.",
        funding_type="Pre-seed",
        runway="12 months",
        team_size=5,
        primary_goal="Onboard 5,000 retailers in 6 months",
        biggest_challenge="Underwriting and retailer retention",
        timeline="6 months",
        decision_style="Data-driven",
    )

    svc = ReportService()
    # Force Supabase persistence & retrieval to empty/no-op
    svc.supabase.save_startup = AsyncMock(return_value=None)
    svc.supabase.save_report = AsyncMock(return_value=None)
    svc.panel.rag.retrieve_for_queries = AsyncMock(
        side_effect=lambda namespace, queries, **kw: RetrievalResult(namespace=namespace)
    )

    has_gemini = bool(settings.gemini_api_key or settings.gemini_api_keys)
    if not has_gemini:
        print("[smoke_panel] No Gemini key found; running with mocked Gemini responses.")
        svc.panel.gemini.generate_model = AsyncMock(
            return_value=PersonaAssessment(
                persona_id="mock",
                name="Mock",
                role="Mock",
                group="business",
                signature_question_answer="Mocked ungrounded answer.",
                score=7,
                verdict="conditional",
                top_reasons=["Reason 1", "Reason 2", "Reason 3"],
                top_risks=["Risk 1", "Risk 2"],
                would_change_mind_if="More field data",
                citations=[],
            )
        )

    try:
        panel = await svc.panel.run_panel(founder)
        print(f"Router selection ({len(panel.selected_personas)}):")
        for sel in panel.selected_personas:
            print(f"  - {sel.persona_id}: {sel.reason}")
        print(f"\nPanel size: {len(panel.assessments)}")
        for a in panel.assessments:
            print(f"  - {a.name} ({a.group}): {a.score}/10 [{a.verdict}]")
        print(f"\nOverall score: {panel.overall_score}/10")
        print(f"Disagreement summary: {panel.disagreement_summary}")
    except Exception as exc:
        print(f"Smoke panel error: {exc}")


if __name__ == "__main__":
    asyncio.run(main())
