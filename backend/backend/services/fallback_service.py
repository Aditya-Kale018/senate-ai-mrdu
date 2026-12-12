from __future__ import annotations

import re
from typing import Any

from backend.schemas.boardroom import BoardroomResponse
from backend.schemas.ceo import CEOResponse
from backend.schemas.combined import CombinedAnalysis
from backend.schemas.digital_twin import DigitalTwinResponse
from backend.schemas.finance import FinanceResponse
from backend.schemas.gtm import GTMResponse
from backend.schemas.hiring import HiringResponse
from backend.schemas.legal import LegalResponse
from backend.schemas.report import ConsensusResponse


DEGRADED_STATUS = "degraded"
DEGRADED_MESSAGE = "AI service temporarily unavailable"
DEGRADED_RECOMMENDATION = "retry in a few minutes"


def _founder_from_context(context: dict[str, Any] | None) -> dict[str, Any]:
    context = context or {}
    return context.get("founder") or context


def _money(value: Any) -> float:
    text = str(value or "").lower().replace(",", "")
    match = re.search(r"[-+]?\d*\.?\d+", text)
    if not match:
        return 0.0
    suffix = text[match.end():].strip()
    multiplier = 1.0
    if suffix.startswith(("cr", "crore")):
        multiplier = 10_000_000
    elif suffix.startswith(("l", "lakh")):
        multiplier = 100_000
    elif suffix.startswith("k"):
        multiplier = 1_000
    elif suffix.startswith("m"):
        multiplier = 1_000_000
    return float(match.group(0)) * multiplier


def _currency(founder: dict[str, Any]) -> tuple[str, str]:
    ctx = founder.get("currency_context") or {}
    return ctx.get("currency_symbol") or "$", ctx.get("currency_code") or "USD"


def _format_money(amount: float, founder: dict[str, Any]) -> str:
    symbol, code = _currency(founder)
    if amount >= 10_000_000 and code == "INR":
        return f"{symbol}{amount / 10_000_000:.1f} Cr"
    if amount >= 100_000 and code == "INR":
        return f"{symbol}{amount / 100_000:.1f}L"
    if amount >= 1_000_000:
        return f"{symbol}{amount / 1_000_000:.1f}M"
    if amount >= 1_000:
        return f"{symbol}{amount / 1_000:.0f}K"
    return f"{symbol}{amount:.0f}"


def _base_fields(score: int, risk: str, short: str, medium: str) -> dict[str, Any]:
    return {
        "status": DEGRADED_STATUS,
        "message": DEGRADED_MESSAGE,
        "score": score,
        "risk_level": risk,
        "short_summary": short,
        "medium_summary": medium,
        "full_analysis": f"{DEGRADED_MESSAGE}; using local rule-based analysis. Recommendation: {DEGRADED_RECOMMENDATION}.",
        "recommendations": [DEGRADED_RECOMMENDATION],
        "risks": ["LLM provider unavailable", "Use this as a conservative interim estimate"],
    }


class FallbackHeuristicEngine:
    @staticmethod
    def ceo(context: dict[str, Any] | None = None) -> CEOResponse:
        founder = _founder_from_context(context)
        name = founder.get("startup_name") or "the company"
        return CEOResponse.model_validate({
            **_base_fields(62, "Medium", "Local fallback active", "Rule-based CEO plan generated while AI is unavailable."),
            "startup_summary": f"{name} should preserve cash, focus on the clearest revenue path, and revisit AI analysis once service recovers.",
            "finance_task": "Estimate burn, runway, and a conservative funding plan from the available founder brief.",
            "hiring_task": "Prioritize only roles tied directly to revenue, delivery, or operational stability.",
            "gtm_task": "Identify the fastest credible path to qualified demand using low-risk channels.",
            "legal_task": "Flag baseline compliance, contracts, data, employment, and operational risks.",
            "ceo_questions": [
                "What is the current monthly burn?",
                "What is the next measurable revenue milestone?",
                "Which constraint most threatens runway?",
            ],
        })

    @staticmethod
    def finance(context: dict[str, Any] | None = None) -> FinanceResponse:
        founder = _founder_from_context(context)
        revenue = _money(founder.get("monthly_revenue"))
        burn = _money(founder.get("monthly_burn") or founder.get("monthly_expenses"))
        if burn <= 0:
            burn = max(revenue * 0.7, 1_000)
        runway_text = str(founder.get("runway") or "")
        runway_match = re.search(r"\d+", runway_text)
        runway_months = int(runway_match.group(0)) if runway_match else 6
        score = max(35, min(82, 50 + (12 - min(runway_months, 12)) * -2 + (10 if revenue > burn else 0)))
        raise_target = burn * 18
        burn_local = f"{_format_money(burn, founder)}/month"
        raise_local = _format_money(raise_target, founder)
        return FinanceResponse.model_validate({
            **_base_fields(score, "Medium" if runway_months >= 6 else "High", "Conservative runway estimate", "Rule-based finance estimate generated locally."),
            "burn_rate": f"{burn_local} (USD benchmark unavailable)",
            "burn_rate_local": burn_local,
            "burn_rate_usd": "USD benchmark unavailable",
            "monthly_burn_local": burn_local,
            "monthly_burn_usd": "USD benchmark unavailable",
            "runway": f"{runway_months} months",
            "revenue_projection": f"Target {_format_money(max(revenue * 2, burn), founder)} monthly revenue within 12 months.",
            "revenue_projection_local": _format_money(max(revenue * 2, burn), founder),
            "revenue_projection_usd": "USD benchmark unavailable",
            "recommended_raise_local": raise_local,
            "recommended_raise_usd": "USD benchmark unavailable",
            "recommendation": f"Keep burn near {burn_local} and plan a minimum {raise_local} buffer before scaling.",
        })

    @staticmethod
    def hiring(context: dict[str, Any] | None = None) -> HiringResponse:
        founder = _founder_from_context(context)
        symbol, _ = _currency(founder)
        return HiringResponse.model_validate({
            **_base_fields(60, "Medium", "Lean hiring plan", "Rule-based hiring recommendation generated locally."),
            "roles": [
                {"title": "Revenue Owner", "priority": "High", "salary": f"{symbol} market range"},
                {"title": "Product/Operations Lead", "priority": "Medium", "salary": f"{symbol} market range"},
                {"title": "Customer Success Generalist", "priority": "Medium", "salary": f"{symbol} market range"},
            ],
            "recommendation": "Hire only for roles that protect revenue, delivery quality, or founder leverage.",
        })

    @staticmethod
    def gtm(context: dict[str, Any] | None = None) -> GTMResponse:
        founder = _founder_from_context(context)
        industry = founder.get("industry") or "target market"
        return GTMResponse.model_validate({
            **_base_fields(58, "Medium", "Lean GTM fallback", "Rule-based GTM recommendation generated locally."),
            "target_market": f"Focus on the narrowest reachable buyer segment in {industry}.",
            "channels": ["Founder-led sales", "Customer referrals", "Targeted outbound", "Proof-driven content"],
            "budget": "Keep spend variable until conversion data is proven.",
            "strategy": "Run low-cost acquisition tests, measure conversion weekly, and shift budget only after repeatable demand appears.",
        })

    @staticmethod
    def legal(context: dict[str, Any] | None = None) -> LegalResponse:
        return LegalResponse.model_validate({
            **_base_fields(64, "Medium", "Baseline risk review", "Rule-based legal and risk checklist generated locally."),
            "documents": ["Customer contract", "Privacy policy", "Employment/IP assignment", "Vendor agreements"],
            "compliance": ["Data handling review", "Tax and entity hygiene", "Employment compliance", "Customer disclosure review"],
            "risks": ["Missing IP assignments", "Weak customer terms", "Unreviewed data/privacy obligations"],
        })

    @classmethod
    def combined(cls, context: dict[str, Any] | None = None) -> CombinedAnalysis:
        founder = _founder_from_context(context)
        return CombinedAnalysis.model_validate({
            "status": DEGRADED_STATUS,
            "message": DEGRADED_MESSAGE,
            "recommendation": DEGRADED_RECOMMENDATION,
            "ceo": cls.ceo(founder).model_dump(),
            "finance": cls.finance(founder).model_dump(),
            "hiring": cls.hiring(founder).model_dump(),
            "gtm": cls.gtm(founder).model_dump(),
            "legal": cls.legal(founder).model_dump(),
        })

    @staticmethod
    def boardroom(context: dict[str, Any] | None = None) -> BoardroomResponse:
        context = context or {}
        question = context.get("question") or "What should we do next?"
        finance = context.get("finance") or {}
        burn = finance.get("monthly_burn_local") or finance.get("burn_rate") or "current burn"
        action = f"Proceed conservatively, protect runway, and retry AI analysis in a few minutes."
        return BoardroomResponse.model_validate({
            "status": DEGRADED_STATUS,
            "message": DEGRADED_MESSAGE,
            "question": question,
            "ceo_opinion": action,
            "finance_opinion": f"Keep {burn} under control until model-backed analysis is restored.",
            "marketing_opinion": "Use low-cost channels and avoid large campaign commitments.",
            "hiring_opinion": "Delay non-critical hiring until cash visibility improves.",
            "operations_opinion": "Stabilize execution and preserve optionality.",
            "growth_opinion": "Prioritize measured growth over aggressive expansion.",
            "debate": [
                {"agent": "CEO Agent", "message": action},
                {"agent": "Finance Agent", "message": f"Burn discipline is the immediate priority: {burn}."},
                {"agent": "Marketing Agent", "message": "Keep acquisition experiments small and measurable."},
                {"agent": "Hiring Agent", "message": "Hire only for revenue or delivery bottlenecks."},
                {"agent": "Operations Agent", "message": "Protect core operations while provider access recovers."},
                {"agent": "Growth Agent", "message": "Do not scale spend without updated AI-backed confidence."},
                {"agent": "Final Senate Verdict", "message": action},
            ],
            "consensus": action,
            "confidence": 45,
            "recommended_action": action,
            "risk_score": 55,
            "decision": action,
        })

    @staticmethod
    def digital_twin(context: dict[str, Any] | None = None) -> DigitalTwinResponse:
        context = context or {}
        decision = (context.get("boardroom") or {}).get("decision") or "Proceed conservatively"
        return DigitalTwinResponse.model_validate({
            "status": DEGRADED_STATUS,
            "message": DEGRADED_MESSAGE,
            "decision": decision,
            "simulation": [
                {"month": 1, "event": "Stabilize burn and confirm baseline operating metrics."},
                {"month": 3, "event": "Review revenue signal before adding fixed costs."},
                {"month": 6, "event": "Reassess hiring and GTM budget after updated AI analysis."},
                {"month": 12, "event": "Scale only channels with measured payback."},
                {"month": 18, "event": "Expand team if runway and conversion metrics are healthy."},
                {"month": 24, "event": "Target disciplined growth with lower operational risk."},
            ],
            "success_probability": 50,
            "risk_probability": 50,
            "expected_revenue": "Conservative growth forecast unavailable while AI is degraded.",
            "expected_runway": "Maintain current runway until live model analysis returns.",
            "verdict": "HIGH_RISK",
            "explanation": f"{DEGRADED_MESSAGE}; using local simulation. Recommendation: {DEGRADED_RECOMMENDATION}.",
        })

    @staticmethod
    def consensus(context: dict[str, Any] | None = None) -> ConsensusResponse:
        return ConsensusResponse(
            recommendation=f"Proceed conservatively and {DEGRADED_RECOMMENDATION}."
        )

    @classmethod
    def for_model(cls, model_name: str, context: dict[str, Any] | None = None) -> Any:
        name = model_name.lower()
        if "combined" in name:
            return cls.combined(context)
        if "ceo" in name:
            return cls.ceo(context)
        if "finance" in name:
            return cls.finance(context)
        if "hiring" in name:
            return cls.hiring(context)
        if "gtm" in name:
            return cls.gtm(context)
        if "legal" in name:
            return cls.legal(context)
        if "boardroom" in name:
            return cls.boardroom(context)
        if "consensus" in name:
            return cls.consensus(context)
        if "digital" in name or "twin" in name:
            return cls.digital_twin(context)
        return cls.combined(context)
