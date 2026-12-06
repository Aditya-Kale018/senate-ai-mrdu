import asyncio
import json
import logging
import statistics
from collections import Counter
from typing import Any

from pydantic import BaseModel, Field

from backend.agents.rag_helper import founder_to_text
from backend.config import settings
from backend.schemas.founder import FounderInput
from backend.schemas.panel import (
    PanelReport,
    PersonaAssessment,
    PersonaSelectionReason,
)
from backend.services.gemini_service import GeminiService
from backend.services.persona_service import PanelPersonaConfig, PersonaService
from backend.services.rag_service import RAGService, RetrievalResult, validate_citations


logger = logging.getLogger("senate.panel")

DEFAULT_TECHNICAL_IDS = [
    "arjun_mehta_architect",
    "emily_carter_ml",
    "fatima_khan_security",
    "rahul_sharma_devops",
    "sophie_laurent_product",
]

DOMAIN_KEYWORDS: dict[str, list[str]] = {
    "biotech": ["biotech", "pharma", "clinical", "drug", "molecule", "trial", "genomic"],
    "food": ["food", "agri", "farm", "crop", "beverage", "restaurant", "fssai", "grocery"],
    "health": ["health", "medical", "patient", "hospital", "doctor", "medtech", "diagnostic"],
    "climate": ["climate", "carbon", "energy", "solar", "battery", "grid", "sustainability"],
    "edtech": ["edtech", "education", "student", "school", "college", "learning", "course"],
    "logistics": ["logistics", "freight", "supply chain", "warehouse", "delivery", "manufacturing"],
    "media": ["media", "gaming", "creator", "video", "content", "streaming", "podcast"],
    "urban": ["urban", "proptech", "real estate", "construction", "city", "municipal", "housing"],
    "social": ["social impact", "ngo", "nonprofit", "public sector", "rural", "underserved"],
}


class _RouterResponse(BaseModel):
    technical: list[PersonaSelectionReason] = Field(default_factory=list)
    domain: list[PersonaSelectionReason] = Field(default_factory=list)


class _DisagreementSummaryResponse(BaseModel):
    summary: str = Field(..., min_length=1)


def aggregate_assessments(assessments: list[PersonaAssessment]) -> dict[str, Any]:
    """Compute overall_score, group_scores, verdict_distribution, most_divided_topics, top_risks in code."""
    if not assessments:
        return {
            "overall_score": 0.0,
            "group_scores": {},
            "verdict_distribution": {"support": 0, "conditional": 0, "oppose": 0},
            "most_divided_topics": [],
            "top_risks": [],
        }

    overall_score = round(sum(a.score for a in assessments) / len(assessments), 2)

    by_group: dict[str, list[int]] = {}
    for a in assessments:
        by_group.setdefault(a.group, []).append(a.score)
    group_scores = {g: round(sum(scores) / len(scores), 2) for g, scores in by_group.items()}

    verdict_counts = Counter(a.verdict for a in assessments)
    verdict_distribution = {
        "support": verdict_counts.get("support", 0),
        "conditional": verdict_counts.get("conditional", 0),
        "oppose": verdict_counts.get("oppose", 0),
    }

    # Highest score variance across groups / personas
    mean_score = overall_score
    divided = sorted(
        assessments,
        key=lambda a: abs(a.score - mean_score),
        reverse=True,
    )[:3]
    most_divided_topics = [
        f"{a.name} ({a.role}, {a.group}): score {a.score}/10 — {a.verdict}"
        for a in divided
    ]

    risk_counter: Counter[str] = Counter()
    for a in assessments:
        for risk in a.top_risks:
            cleaned = risk.strip()
            if cleaned:
                risk_counter[cleaned] += 1
    top_risks = [risk for risk, _ in risk_counter.most_common(5)]

    return {
        "overall_score": overall_score,
        "group_scores": group_scores,
        "verdict_distribution": verdict_distribution,
        "most_divided_topics": most_divided_topics,
        "top_risks": top_risks,
    }


class PanelService:
    """Layer 2 Assessor Panel: router -> namespace retrieval -> parallel personas -> code aggregator."""

    def __init__(
        self,
        gemini_service: GeminiService | None = None,
        persona_service: PersonaService | None = None,
        rag_service: RAGService | None = None,
    ) -> None:
        self.gemini = gemini_service or GeminiService()
        self.personas = persona_service or PersonaService()
        self.rag = rag_service or RAGService(
            gemini_service=self.gemini,
            persona_service=self.personas,
        )

    async def route_personas(
        self,
        founder: FounderInput,
    ) -> tuple[list[PanelPersonaConfig], list[PersonaSelectionReason]]:
        tech_pool = self.personas.get_panel_personas("technical")
        domain_pool = self.personas.get_panel_personas("domain")
        business_pool = self.personas.get_panel_personas("business")

        tech_by_id = {p.id: p for p in tech_pool}
        domain_by_id = {p.id: p for p in domain_pool}

        selected_tech: list[PanelPersonaConfig] = []
        selected_domain: list[PanelPersonaConfig] = []
        reasons: list[PersonaSelectionReason] = []

        try:
            tech_list = "\n".join(f"- {p.id}: {p.role} ({p.lens})" for p in tech_pool)
            domain_list = "\n".join(f"- {p.id}: {p.role} ({p.lens})" for p in domain_pool)
            prompt = (
                "Select the most relevant technical and domain personas for this startup.\n"
                f"Max technical: {settings.panel_max_technical}. Max domain: {settings.panel_max_domain}.\n\n"
                f"STARTUP:\n{founder_to_text(founder)}\n\n"
                f"TECHNICAL PERSONAS:\n{tech_list}\n\n"
                f"DOMAIN PERSONAS:\n{domain_list}\n\n"
                "Return JSON: {\"technical\": [{\"persona_id\": \"...\", \"reason\": \"...\"}], "
                "\"domain\": [{\"persona_id\": \"...\", \"reason\": \"...\"}]}"
            )
            router_gemini = GeminiService()
            router_gemini.model_name = settings.panel_router_model
            try:
                routed = await router_gemini.generate_model(
                    prompt,
                    _RouterResponse,
                    agent_name="panel_router",
                )
            except Exception as router_exc:
                if settings.panel_router_model != settings.model_name:
                    logger.warning(
                        "Panel router model '%s' failed (%s); retrying once with default model '%s'.",
                        settings.panel_router_model,
                        router_exc,
                        settings.model_name,
                    )
                    router_gemini.model_name = settings.model_name
                    routed = await router_gemini.generate_model(
                        prompt,
                        _RouterResponse,
                        agent_name="panel_router_fallback",
                    )
                else:
                    raise
            for item in routed.technical[: settings.panel_max_technical]:
                if item.persona_id in tech_by_id and tech_by_id[item.persona_id] not in selected_tech:
                    selected_tech.append(tech_by_id[item.persona_id])
                    reasons.append(item)
            for item in routed.domain[: settings.panel_max_domain]:
                if item.persona_id in domain_by_id and domain_by_id[item.persona_id] not in selected_domain:
                    selected_domain.append(domain_by_id[item.persona_id])
                    reasons.append(item)
        except Exception as exc:
            logger.warning("Panel router LLM failed, falling back to keywords: %s", exc)

        # Keyword fallback if router returned nothing or failed
        if not selected_domain:
            text_lower = founder_to_text(founder).lower()
            for p in domain_pool:
                kws = DOMAIN_KEYWORDS.get(p.namespace, [])
                if any(kw in text_lower for kw in kws):
                    selected_domain.append(p)
                    reasons.append(PersonaSelectionReason(persona_id=p.id, reason="Keyword match"))
                    if len(selected_domain) >= settings.panel_max_domain:
                        break

        if not selected_tech:
            for pid in DEFAULT_TECHNICAL_IDS[: settings.panel_max_technical]:
                if pid in tech_by_id:
                    selected_tech.append(tech_by_id[pid])
                    reasons.append(PersonaSelectionReason(persona_id=pid, reason="Default technical set"))

        for p in business_pool:
            reasons.append(PersonaSelectionReason(persona_id=p.id, reason="Core business panel"))

        return selected_tech + selected_domain + business_pool, reasons

    async def _retrieve_by_namespace(
        self,
        personas: list[PanelPersonaConfig],
        founder_text: str,
    ) -> dict[str, RetrievalResult]:
        by_ns: dict[str, list[PanelPersonaConfig]] = {}
        for p in personas:
            by_ns.setdefault(p.namespace, []).append(p)

        async def _fetch(ns: str, group_personas: list[PanelPersonaConfig]) -> tuple[str, RetrievalResult]:
            queries = [
                f"{founder_text}\nFocus: {'; '.join(p.retrieval_query_hints)}"
                for p in group_personas
            ]
            try:
                res = await self.rag.retrieve_for_queries(namespace=ns, queries=queries)
                return ns, res
            except Exception as exc:
                logger.warning("Panel retrieval failed for namespace %s: %s", ns, exc)
                return ns, RetrievalResult(namespace=ns)

        pairs = await asyncio.gather(*(_fetch(ns, plist) for ns, plist in by_ns.items()))
        return dict(pairs)

    async def _assess_persona(
        self,
        persona: PanelPersonaConfig,
        founder_text: str,
        retrieval: RetrievalResult,
        rules_text: str,
        semaphore: asyncio.Semaphore,
    ) -> PersonaAssessment:
        async with semaphore:
            context_block = (
                f"RETRIEVED KNOWLEDGE CHUNKS (cite using chunk_id e.g. C1, C2):\n{retrieval.formatted_context}"
                if retrieval.chunks
                else "RETRIEVED KNOWLEDGE CHUNKS: None available. Do not invent citations; return citations: []."
            )
            prompt = (
                f"You are {persona.name}, {persona.role} (group: {persona.group}).\n"
                f"Voice: {persona.voice}\n"
                f"Lens: {persona.lens}\n"
                f"Signature question: {persona.signature_question}\n"
                f"Won't budge on: {persona.wont_budge_on}\n"
                f"Blind spot: {persona.blind_spot}\n"
                f"Watches for: {persona.watches_for}\n\n"
                f"SHARED BEHAVIOUR RULES:\n{rules_text}\n\n"
                f"STARTUP:\n{founder_text}\n\n"
                f"{context_block}\n\n"
                "Return JSON matching PersonaAssessment: "
                "persona_id, name, role, group, signature_question, signature_question_answer, "
                "score (int 1-10), verdict ('support'|'conditional'|'oppose'), "
                "top_reasons (list of 3 strings), top_risks (list of 2 strings), "
                "would_change_mind_if (string), citations (list of {chunk_id, source_title, quote_or_summary})."
            )
            result = await self.gemini.generate_model(
                prompt,
                PersonaAssessment,
                agent_name=f"panel_{persona.id}",
            )
            result.persona_id = persona.id
            result.name = persona.name
            result.role = persona.role
            result.group = persona.group
            result.signature_question = persona.signature_question
            result.citations = validate_citations(
                list(result.citations),
                retrieval.valid_citation_ids,
            )
            return result

    async def _summarize_disagreements(
        self,
        assessments: list[PersonaAssessment],
        metrics: dict[str, Any],
    ) -> str:
        if not assessments:
            return "No panel assessments were generated."
        try:
            compact = [
                {
                    "name": a.name,
                    "group": a.group,
                    "score": a.score,
                    "verdict": a.verdict,
                    "top_reasons": a.top_reasons,
                    "top_risks": a.top_risks,
                }
                for a in assessments
            ]
            prompt = (
                "Write a concise 3-5 sentence plain-prose summary of where the Assessor Panel "
                "agrees and disagrees, grounded strictly in these assessments and metrics.\n\n"
                f"METRICS: {json.dumps(metrics)}\n\n"
                f"ASSESSMENTS: {json.dumps(compact)}\n\n"
                'Return JSON: {"summary": "..."}'
            )
            res = await self.gemini.generate_model(
                prompt,
                _DisagreementSummaryResponse,
                agent_name="panel_summary",
            )
            return res.summary
        except Exception as exc:
            logger.warning("Panel disagreement summary failed: %s", exc)
            return (
                f"Panel overall score is {metrics['overall_score']}/10 across "
                f"{len(assessments)} assessors."
            )

    async def run_panel(self, founder: FounderInput) -> PanelReport:
        founder_text = founder_to_text(founder)
        selected_personas, selection_reasons = await self.route_personas(founder)
        ns_retrievals = await self._retrieve_by_namespace(selected_personas, founder_text)

        rules = self.personas.get_shared_behaviour_rules()
        rules_text = "\n".join(f"{i}. {r}" for i, r in enumerate(rules, start=1))
        semaphore = asyncio.Semaphore(settings.panel_concurrency)

        assessments = await asyncio.gather(
            *(
                self._assess_persona(
                    persona=p,
                    founder_text=founder_text,
                    retrieval=ns_retrievals.get(p.namespace, RetrievalResult(namespace=p.namespace)),
                    rules_text=rules_text,
                    semaphore=semaphore,
                )
                for p in selected_personas
            )
        )

        metrics = aggregate_assessments(list(assessments))
        summary = await self._summarize_disagreements(list(assessments), metrics)

        return PanelReport(
            selected_personas=selection_reasons,
            assessments=list(assessments),
            overall_score=metrics["overall_score"],
            group_scores=metrics["group_scores"],
            verdict_distribution=metrics["verdict_distribution"],
            most_divided_topics=metrics["most_divided_topics"],
            top_risks=metrics["top_risks"],
            disagreement_summary=summary,
        )
