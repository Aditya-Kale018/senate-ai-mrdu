-- Enable pgvector extension
create extension if not exists vector;

-- Store embedded domain knowledge chunks, partitioned by cluster namespace
create table if not exists knowledge_chunks (
    id uuid primary key default gen_random_uuid(),
    namespace text not null,
    persona_id text,
    source_title text not null,
    source_url text,
    content text not null,
    metadata jsonb not null default '{}'::jsonb,
    embedding vector(768) not null,
    created_at timestamptz not null default now()
);

-- Fast namespace filtering and HNSW cosine similarity search (768-dim)
create index if not exists idx_knowledge_chunks_namespace
    on knowledge_chunks (namespace);

create index if not exists idx_knowledge_chunks_embedding_hnsw
    on knowledge_chunks using hnsw (embedding vector_cosine_ops);

-- Namespace-scoped vector similarity search RPC
create or replace function match_knowledge_chunks(
    query_embedding vector(768),
    match_namespace text,
    match_count int default 8,
    similarity_threshold float default 0.3
)
returns table (
    id uuid,
    namespace text,
    persona_id text,
    source_title text,
    source_url text,
    content text,
    metadata jsonb,
    similarity float
)
language sql
stable
as $$
    select
        kc.id,
        kc.namespace,
        kc.persona_id,
        kc.source_title,
        kc.source_url,
        kc.content,
        kc.metadata,
        1 - (kc.embedding <=> query_embedding) as similarity
    from knowledge_chunks kc
    where kc.namespace = match_namespace
      and 1 - (kc.embedding <=> query_embedding) >= similarity_threshold
    order by kc.embedding <=> query_embedding asc
    limit match_count;
$$;
