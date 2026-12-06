from typing import Any

from fastapi import HTTPException, status

from backend.config import settings
from backend.schemas.founder import FounderInput
from backend.schemas.report import ReportResponse


class SupabaseService:
    def __init__(self) -> None:
        self.url = settings.supabase_url
        self.key = settings.supabase_key
        self._client: Any | None = None

    @property
    def is_configured(self) -> bool:
        return bool(self.url and self.key)

    def _get_client(self) -> Any:
        if not self.is_configured:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_KEY.",
            )

        if self._client is None:
            try:
                from supabase import create_client
            except ImportError as exc:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="supabase dependency is not installed.",
                ) from exc

            self._client = create_client(self.url, self.key)

        return self._client

    async def save_startup(self, founder: FounderInput) -> str | None:
        if not self.is_configured:
            return None

        try:
            response = (
                self._get_client()
                .table("startups")
                .insert(
                    {
                        "name": founder.startup_name,
                        "idea": founder.idea,
                        "funding": founder.funding,
                        "goal": founder.goal,
                        "user_type": founder.user_type,
                    }
                )
                .execute()
            )
            data = response.data or []
            return str(data[0]["id"]) if data else None
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to save startup to Supabase: {exc}",
            ) from exc

    async def save_report(
        self,
        startup_id: str | None,
        report: ReportResponse,
        user_type: str = "startup",
    ) -> None:
        if not self.is_configured or startup_id is None:
            return

        payload = report.model_dump()
        try:
            (
                self._get_client()
                .table("reports")
                .insert(
                    {
                        "startup_id": startup_id,
                        "finance": payload["finance"],
                        "hiring": payload["hiring"],
                        "gtm": payload["gtm"],
                        "legal": payload["legal"],
                        "boardroom": payload["boardroom"],
                        "health": payload["health"],
                        "report": payload,
                        "user_type": user_type,
                    }
                )
                .execute()
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to save report to Supabase: {exc}",
            ) from exc

    async def save_panel_report(self, report_id: str, panel_payload: dict[str, Any]) -> None:
        """Best-effort update of an existing reports row with the Assessor Panel output."""
        if not self.is_configured or not report_id:
            return
        try:
            (
                self._get_client()
                .table("reports")
                .update({"panel": panel_payload})
                .eq("id", report_id)
                .execute()
            )
        except Exception:
            # Best-effort persistence: never fail /api/panel if Supabase update fails
            pass

    async def upsert_knowledge_chunks(
        self,
        chunks: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """Upsert embedded knowledge chunks into Supabase pgvector."""
        if not chunks:
            return []

        try:
            response = (
                self._get_client()
                .table("knowledge_chunks")
                .upsert(chunks)
                .execute()
            )
            return list(response.data or [])
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to upsert knowledge chunks to Supabase: {exc}",
            ) from exc

    async def match_knowledge_chunks(
        self,
        query_embedding: list[float],
        namespace: str,
        match_count: int | None = None,
        similarity_threshold: float | None = None,
    ) -> list[dict[str, Any]]:
        """Retrieve top-k knowledge chunks for a single cluster namespace."""
        top_k = match_count if match_count is not None else settings.rag_top_k
        threshold = (
            similarity_threshold
            if similarity_threshold is not None
            else settings.rag_similarity_threshold
        )
        try:
            response = (
                self._get_client()
                .rpc(
                    "match_knowledge_chunks",
                    {
                        "query_embedding": query_embedding,
                        "match_namespace": namespace,
                        "match_count": top_k,
                        "similarity_threshold": threshold,
                    },
                )
                .execute()
            )
            return list(response.data or [])
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to match knowledge chunks in Supabase: {exc}",
            ) from exc
