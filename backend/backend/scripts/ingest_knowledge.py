"""Offline ingestion script: walks backend/knowledge/<namespace>/ for .md, .txt, .pdf,
chunks (~500-800 tokens, ~100 overlap, paragraph-aware), embeds via Gemini, and upserts
idempotently into Supabase knowledge_chunks.
"""

import argparse
import asyncio
import hashlib
import logging
from pathlib import Path
from typing import Any

from backend.services.gemini_service import GeminiService
from backend.services.supabase_service import SupabaseService


logger = logging.getLogger("senate.ingest")
SUPPORTED_EXTENSIONS = {".md", ".txt", ".pdf"}


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


def chunk_text(
    text: str,
    min_tokens: int = 500,
    max_tokens: int = 800,
    overlap_tokens: int = 100,
) -> list[str]:
    """Paragraph-aware chunking targeting 500-800 tokens with ~100 token overlap."""
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    if not paragraphs:
        return []

    chunks: list[str] = []
    current_parts: list[str] = []
    current_tokens = 0

    for para in paragraphs:
        p_tokens = estimate_tokens(para)
        if current_parts and current_tokens + p_tokens > max_tokens:
            chunks.append("\n\n".join(current_parts))
            # Build overlap tail from the end of current_parts
            overlap_parts: list[str] = []
            overlap_count = 0
            for prev in reversed(current_parts):
                prev_t = estimate_tokens(prev)
                if overlap_count + prev_t > overlap_tokens and overlap_parts:
                    break
                overlap_parts.insert(0, prev)
                overlap_count += prev_t
            current_parts = overlap_parts
            current_tokens = overlap_count

        current_parts.append(para)
        current_tokens += p_tokens

    if current_parts:
        # Merge tiny trailing chunk if previous chunk has room
        if chunks and current_tokens < min_tokens // 2:
            last = chunks[-1]
            if estimate_tokens(last) + current_tokens <= max_tokens + 100:
                chunks[-1] = f"{last}\n\n" + "\n\n".join(current_parts)
                return chunks
        chunks.append("\n\n".join(current_parts))

    return chunks


def read_document(path: Path) -> str:
    if path.suffix.lower() == ".pdf":
        try:
            from pypdf import PdfReader
        except ImportError as exc:
            raise RuntimeError("pypdf is required to ingest .pdf files") from exc
        reader = PdfReader(str(path))
        return "\n\n".join((page.extract_text() or "").strip() for page in reader.pages)
    return path.read_text(encoding="utf-8", errors="replace")


def content_hash(namespace: str, source_title: str, chunk_index: int, text: str) -> str:
    raw = f"{namespace}::{source_title}::{chunk_index}::{text}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


async def embed_with_retry(
    gemini: GeminiService,
    text: str,
    max_attempts: int = 4,
) -> list[float]:
    delay = 1.5
    for attempt in range(1, max_attempts + 1):
        try:
            return await gemini.embed_text(text, task_type="RETRIEVAL_DOCUMENT")
        except Exception as exc:
            if attempt == max_attempts:
                raise
            logger.warning("Embedding retry %s/%s after error: %s", attempt, max_attempts, exc)
            await asyncio.sleep(delay)
            delay *= 2
    raise RuntimeError("Unreachable")


async def ingest_directory(knowledge_root: Path, batch_size: int = 10) -> dict[str, int]:
    gemini = GeminiService()
    supabase = SupabaseService()
    summary: dict[str, int] = {}

    if not knowledge_root.exists():
        raise FileNotFoundError(f"Knowledge directory not found: {knowledge_root}")

    for ns_dir in sorted(p for p in knowledge_root.iterdir() if p.is_dir()):
        namespace = ns_dir.name
        files = sorted(
            f for f in ns_dir.rglob("*") if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS
        )
        ns_count = 0
        batch: list[dict[str, Any]] = []

        for file_path in files:
            text = read_document(file_path)
            chunks = chunk_text(text)
            for idx, chunk in enumerate(chunks):
                chash = content_hash(namespace, file_path.name, idx, chunk)
                embedding = await embed_with_retry(gemini, chunk)
                batch.append(
                    {
                        "id": chash[:32],  # deterministic idempotency key if uuid/text, or stored in metadata
                        "namespace": namespace,
                        "source_title": file_path.name,
                        "content": chunk,
                        "metadata": {
                            "chunk_index": idx,
                            "content_hash": chash,
                            "relative_path": str(file_path.relative_to(knowledge_root)),
                        },
                        "embedding": embedding,
                    }
                )
                if len(batch) >= batch_size:
                    await supabase.upsert_knowledge_chunks(batch)
                    ns_count += len(batch)
                    batch.clear()

        if batch:
            await supabase.upsert_knowledge_chunks(batch)
            ns_count += len(batch)
            batch.clear()

        summary[namespace] = ns_count
        print(f"[{namespace}] ingested {ns_count} chunks from {len(files)} files")

    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest domain knowledge into Supabase pgvector.")
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "knowledge",
        help="Path to knowledge/<namespace>/ root",
    )
    parser.add_argument("--batch-size", type=int, default=10)
    args = parser.parse_args()
    asyncio.run(ingest_directory(args.root, batch_size=args.batch_size))


if __name__ == "__main__":
    main()
