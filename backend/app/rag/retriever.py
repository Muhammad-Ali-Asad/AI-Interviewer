from uuid import UUID

from sqlalchemy import text
from sqlmodel import Session

from app.models import DocumentChunk
from app.providers.factory import get_embedding_provider
from app.rag.chunking import chunk_text


async def store_document_chunks(
    session: Session,
    user_id: UUID,
    source_type: str,
    source_id: UUID,
    raw_text: str,
) -> int:
    chunks = chunk_text(raw_text)
    if not chunks:
        return 0
    provider = get_embedding_provider()
    embeddings = await provider.embed(chunks)
    for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
        doc_chunk = DocumentChunk(
            user_id=user_id,
            source_type=source_type,
            source_id=source_id,
            chunk_index=i,
            content=chunk,
            embedding=embedding,
        )
        session.add(doc_chunk)
    session.flush()
    return len(chunks)


async def retrieve_relevant_chunks(
    session: Session,
    user_id: UUID,
    query: str,
    source_type: str | None = None,
    source_id: UUID | None = None,
    top_k: int = 5,
) -> list[str]:
    provider = get_embedding_provider()
    query_embedding = (await provider.embed([query]))[0]
    query_vec = "[" + ",".join(str(v) for v in query_embedding) + "]"
    conditions = ["user_id = :user_id"]
    params: dict = {"user_id": str(user_id), "embedding": query_vec, "top_k": top_k}
    if source_type:
        conditions.append("source_type = :source_type")
        params["source_type"] = source_type
    if source_id:
        conditions.append("source_id = :source_id")
        params["source_id"] = str(source_id)
    where_clause = " AND ".join(conditions)
    sql = text(
        f"SELECT content FROM documentchunk "
        f"WHERE {where_clause} "
        f"ORDER BY embedding <=> CAST(:embedding AS vector) "
        f"LIMIT :top_k"
    )
    rows = session.execute(sql, params).fetchall()
    return [row[0] for row in rows]
