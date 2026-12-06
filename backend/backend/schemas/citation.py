from pydantic import BaseModel


class Citation(BaseModel):
    chunk_id: str
    source_title: str
    quote_or_summary: str
    similarity: float | None = None
