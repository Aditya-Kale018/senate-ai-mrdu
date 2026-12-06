import asyncio
import hashlib
import logging
from typing import Any

from pydantic import BaseModel, Field

from backend.config import settings
from backend.schemas.citation import Citation
from backend.services.gemini_service import GeminiService
from backend.services.persona_service import ExecutiveAgentName, PersonaService
from backend.services.supabase_service import SupabaseService


logger = logging.getLogger("senate.rag")


class RetrievedChunk(BaseModel):
    citation_id: str
    chunk_id: str
    source_title: str
    source_url: str | None = None
    content: str
    similarity: float
    metadata: dict[str, Any] = Field(default_factory=dict)


class RetrievalResult(BaseModel):
    namespace: str
    chunks: list[RetrievedChunk] = Field(default_factory=list)
    formatted_context: str = ""

    @property
    def valid_citation_ids(self) -> set[str]:
        return {c.citation_id for c in self.chunks}


def validate_citations(
    citations: list[Citation],
    valid_ids: set[str],
) -> list[Citation]:
    """Drop any citation whose chunk_id was not in the retrieved set."""
    if not valid_ids:
        return []
    return [c for c in citations if c.chunk_id in valid_ids]


class RAGService:
    """Namespace-scoped retrieval with in-memory query embedding cache and deduplication."""

    _EMBEDDING_CACHE: dict[str, list[float]] = {}

    def __init__(
        self,
        gemini_service: GeminiService | None = None,
        supabase_service: SupabaseService | None = None,
        persona_service: PersonaService | None = None,
    ) -> None:
        self.gemini = gemini_service or GeminiService()
        self.supabase = supabase_service or SupabaseService()
        self.personas = persona_service or PersonaService()

    async def _embed_cached(self, text: str) -> list[float]:
        key = hashlib.sha256(text.encode("utf-8")).hexdigest()
        if key in self._EMBEDDING_CACHE:
            return self._EMBEDDING_CACHE[key]
        emb = await self.gemini.embed_text(text, task_type="RETRIEVAL_QUERY")
        self._EMBEDDING_CACHE[key] = emb
        return emb

    async def retrieve_for_queries(
        self,
        namespace: str,
        queries: list[str],
        top_k: int | None = None,
        similarity_threshold: float | None = None,
    ) -> RetrievalResult:
        if not queries:
            return RetrievalResult(namespace=namespace)

        k = top_k if top_k is not None else settings.rag_top_k
        embeddings = await asyncio.gather(*(self._embed_cached(q) for q in queries))

        raw_results = await asyncio.gather(
            *(
                self.supabase.match_knowledge_chunks(
                    query_embedding=emb,
                    namespace=namespace,
                    match_count=k,
                    similarity_threshold=similarity_threshold,
                )
                for emb in embeddings
            )
        )

        deduped: dict[str, dict[str, Any]] = {}
        for rows in raw_results:
            for row in rows:
                cid = str(row["id"])
                if cid not in deduped or float(row.get("similarity", 0.0)) > float(
                    deduped[cid].get("similarity", 0.0)
                ):
                    deduped[cid] = row

        sorted_rows = sorted(
            deduped.values(),
            key=lambda r: float(r.get("similarity", 0.0)),
            reverse=True,
        )[:k]

        chunks: list[RetrievedChunk] = []
        context_lines: list[str] = []
        for idx, row in enumerate(sorted_rows, start=1):
            label = f"C{idx}"
            chunk = RetrievedChunk(
                citation_id=label,
                chunk_id=str(row["id"]),
                source_title=str(row.get("source_title", "Untitled")),
                source_url=row.get("source_url"),
                content=str(row.get("content", "")),
                similarity=float(row.get("similarity", 0.0)),
                metadata=dict(row.get("metadata") or {}),
            )
            chunks.append(chunk)
            context_lines.append(
                f"[{label}] {chunk.source_title} (sim={chunk.similarity:.2f}):\n{chunk.content}"
            )

        return RetrievalResult(
            namespace=namespace,
            chunks=chunks,
            formatted_context="\n\n".join(context_lines),
        )

    async def retrieve_for_executive(
        self,
        agent_name: ExecutiveAgentName,
        founder_text: str,
        top_k: int | None = None,
    ) -> RetrievalResult:
        cfg = self.personas.get_executive_agent(agent_name)
        queries = [f"{founder_text}\nFocus: {hint}" for hint in cfg.retrieval_query_hints]
        return await self.retrieve_for_queries(
            namespace=cfg.namespace,
            queries=queries,
            top_k=top_k,
        )
