"""End-to-end smoke test for the full SenateAI RAG + Assessor Panel pipeline.
Do NOT run without valid SUPABASE_URL, SUPABASE_KEY, and GEMINI_API_KEY in .env.
"""

import asyncio
from backend.schemas.founder import FounderInput
from backend.services.report_service import ReportService


async def main() -> None:
    founder = FounderInput(
        startup_name="LedgerPulse",
        idea="Automated B2B invoice reconciliation and GST compliance for Indian SMBs using AI.",
        funding="$500k pre-seed",
        goal="Reach $50k MRR in 9 months",
        user_type="startup",
        industry="FinTech",
        company_stage="Pre-seed",
        country="India",
        founder_count=2,
        startup_description="Automated B2B invoice reconciliation and GST compliance for Indian SMBs.",
        funding_type="Pre-seed",
        runway="12 months",
        team_size=4,
        primary_goal="Reach $50k MRR in 9 months",
        biggest_challenge="SMB acquisition",
        timeline="9 months",
        decision_style="Data-driven",
    )

    service = ReportService()
    try:
        report = await service.generate(founder)
        print("=== EXECUTIVE AGENTS CITATIONS ===")
        for name, block in [
            ("Finance", report.finance),
            ("Hiring", report.hiring),
            ("GTM", report.gtm),
            ("Legal", report.legal),
        ]:
            print(f"  {name}: {len(block.citations)} citations")

        if report.panel:
            print("\n=== ASSESSOR PANEL ===")
            print(f"  Selected personas ({len(report.panel.selected_personas)}):")
            for sel in report.panel.selected_personas:
                print(f"    - {sel.persona_id}: {sel.reason}")
            print(f"  Panel size: {len(report.panel.assessments)}")
            print(f"  Overall score: {report.panel.overall_score}/10")
            print(f"  Verdict split: {report.panel.verdict_distribution}")
        else:
            print("\n=== ASSESSOR PANEL: None (disabled or failed) ===")
    except Exception as exc:
        print(f"End-to-end run failed: {exc}")


if __name__ == "__main__":
    asyncio.run(main())
