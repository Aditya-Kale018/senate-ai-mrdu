import logging
from typing import Any, TypeVar

from pydantic import BaseModel

from backend.schemas.founder import FounderInput
from backend.services.gemini_service import GeminiService
from backend.services.persona_service import ExecutiveAgentName
from backend.services.rag_service import RAGService, RetrievalResult, validate_citations


logger = logging.getLogger("senate.agent.rag")
ModelT = TypeVar("ModelT", bound=BaseModel)


def founder_to_text(founder: FounderInput) -> str:
    return (
        f"Startup: {founder.startup_name}. "
        f"Idea: {founder.idea}. "
        f"Funding: {founder.funding}. "
        f"Goal: {founder.goal}. "
        f"User type: {founder.user_type}."
    )


async def run_grounded_executive_agent(
    *,
    agent_name: ExecutiveAgentName,
    prompt_file: str,
    payload: dict[str, Any],
    founder: FounderInput,
    response_model: type[ModelT],
    gemini_service: GeminiService,
    rag_service: RAGService | None = None,
) -> ModelT:
    rag = rag_service or RAGService(gemini_service=gemini_service)
    retrieval: RetrievalResult | None = None

    try:
        retrieval = await rag.retrieve_for_executive(agent_name, founder_to_text(founder))
    except Exception as exc:
        logger.warning("RAG retrieval failed for %s, falling back to ungrounded: %s", agent_name, exc)
        retrieval = None

    base_prompt = gemini_service.build_prompt(prompt_file, payload)
    if retrieval and retrieval.chunks:
        prompt = (
            f"{base_prompt}\n\n"
            f"RETRIEVED KNOWLEDGE CHUNKS (cite using chunk_id e.g. C1, C2):\n"
            f"{retrieval.formatted_context}"
        )
    else:
        prompt = base_prompt

    result = await gemini_service.generate_model(
        prompt,
        response_model,
        agent_name=agent_name.lower(),
        fallback_context=payload,
    )

    if hasattr(result, "citations"):
        valid_ids = retrieval.valid_citation_ids if retrieval else set()
        result.citations = validate_citations(list(result.citations), valid_ids)

    return result
