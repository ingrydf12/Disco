from functools import lru_cache
import hashlib
import json
import re
import sqlite3
from typing import Optional
from services.extraction_service import PROMPT_VERSION

from schemas.LiteratureReviewType import ReviewType, SCHEMAS
from schemas.PaperDetails import PaperAnalysis

@lru_cache(maxsize=8)
def schema_hash(review_type: ReviewType) -> str:
    schema = SCHEMAS[review_type]
    payload = {
        "review_type": review_type.name,
        "prompt_version": PROMPT_VERSION,
        "pydantic_schema": PaperAnalysis.model_json_schema(),
        "fields": {
            name: {
                "kind": spec.kind,
                "candidates": list(spec.candidates),
            }
            for name, spec in schema.fields.items()
        },
    }
    return hashlib.sha256(
        json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")
    ).hexdigest()

def _normalize_entity_key(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip().lower())

def _extract_graph_entities(paper: PaperAnalysis) -> list[tuple[str, str, str]]:
    raw_groups: list[tuple[str, list[str]]] = [
        ("dataset", paper.datasets_used),
        ("concept", paper.concepts_and_keywords),
        ("foundational_work", paper.referenced_foundational_work),
        ("author", paper.authors),
        ("methodology", [paper.core_methodology] if paper.core_methodology else []),
    ]

    seen: set[tuple[str, str]] = set()
    entities: list[tuple[str, str, str]] = []

    for entity_type, items in raw_groups:
        for item in items:
            display = item.strip()
            if not display:
                continue
            norm = _normalize_entity_key(display)
            key = (entity_type, norm)
            if key not in seen:
                seen.add(key)
                entities.append((entity_type, norm, display))

    return entities

def get_cached_analysis(
    conn: sqlite3.Connection,
    paper_id: str,
    review_type: ReviewType,
    model: Optional[str] = None,
) -> Optional[PaperAnalysis]:
    s_hash = schema_hash(review_type)

    if model:
        row = conn.execute(
            """
            SELECT result_json
            FROM analysis_run
            WHERE paper_id = ?
              AND review_type = ?
              AND schema_hash = ?
              AND model = ?
              AND status = 'ok'
            ORDER BY finished_at DESC, id DESC
            LIMIT 1
            """,
            (paper_id, review_type.value, s_hash, model),
        ).fetchone()
    else:
        row = conn.execute(
            """
            SELECT result_json
            FROM analysis_run
            WHERE paper_id = ?
              AND review_type = ?
              AND schema_hash = ?
              AND status = 'ok'
            ORDER BY finished_at DESC, id DESC
            LIMIT 1
            """,
            (paper_id, review_type.value, s_hash),
        ).fetchone()

    if row is None or not row["result_json"]:
        return None

    data = json.loads(row["result_json"])
    data["paper_id"] = paper_id
    data["review_type"] = review_type.value
    data["from_cache"] = True
    return PaperAnalysis.model_validate(data)

def persist_analysis(
    conn: sqlite3.Connection,
    paper: PaperAnalysis,
    review_type: ReviewType,
    *,
    paper_id: str,
    thread_id: Optional[int] = None,
    app_version: Optional[str] = None,
    model: Optional[str] = None,
    prompt_version: Optional[str] = None,
    status: str = "ok",
    error_message: Optional[str] = None,
    duration_ms: Optional[int] = None,
) -> int:
    s_hash = schema_hash(review_type)

    paper_payload = paper.model_copy(
        update={
            "paper_id": paper_id,
            "review_type": review_type,
        }
    )
    result_json = paper_payload.model_dump_json()

    with conn:
        cur = conn.execute(
            """
            INSERT INTO analysis_run (
                paper_id,
                review_type,
                schema_hash,
                app_version,
                model,
                prompt_version,
                status,
                result_json,
                error_message,
                duration_ms,
                finished_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
            """,
            (
                paper_id,
                review_type.value,
                s_hash,
                app_version,
                model,
                prompt_version,
                status,
                result_json,
                error_message,
                duration_ms,
            ),
        )
        run_id = int(cur.lastrowid)

        entities = _extract_graph_entities(paper_payload)
        if entities:
            conn.executemany(
                """
                INSERT OR IGNORE INTO paper_graph_entity (
                    run_id,
                    paper_id,
                    entity_type,
                    normalized_value,
                    display_value
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                [
                    (run_id, paper_id, e_type, norm_val, disp_val)
                    for e_type, norm_val, disp_val in entities
                ],
            )

        if thread_id is not None:
            conn.execute(
                """
                INSERT INTO chat_thread_paper (thread_id, paper_id, run_id)
                VALUES (?, ?, ?)
                ON CONFLICT(thread_id, paper_id) DO UPDATE SET
                    run_id = excluded.run_id,
                    added_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                """,
                (thread_id, paper_id, run_id),
            )

    return run_id

def append_raw_log(
    conn: sqlite3.Connection,
    run_id: int,
    raw_response: str,
    validation_errors: Optional[str] = None,
) -> None:
    with conn:
        conn.execute(
            """
            INSERT INTO analysis_raw_log (run_id, raw_response, validation_errors)
            VALUES (?, ?, ?)
            """,
            (run_id, raw_response, validation_errors),
        )

def load_analysis(conn: sqlite3.Connection, run_id: int) -> PaperAnalysis:
    row = conn.execute(
        "SELECT paper_id, review_type, result_json FROM analysis_run WHERE id = ?",
        (run_id,),
    ).fetchone()
    if row is None:
        raise KeyError(f"run {run_id} não encontrado")

    data = json.loads(row["result_json"]) if row["result_json"] else {}
    data["paper_id"] = row["paper_id"]
    data["review_type"] = row["review_type"]
    return PaperAnalysis.model_validate(data)

def list_runs(conn: sqlite3.Connection, paper_id: Optional[str] = None) -> list[dict]:
    if paper_id is None:
        rows = conn.execute("SELECT * FROM analysis_run ORDER BY id DESC").fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM analysis_run WHERE paper_id = ? ORDER BY id DESC",
            (paper_id,),
        ).fetchall()
    return [dict(r) for r in rows]

def upsert_paper(conn: sqlite3.Connection, paper_entry: dict) -> str:
    pid = paper_entry["id"]
    title = paper_entry.get("title")
    authors_json = json.dumps(paper_entry.get("authors") or [], ensure_ascii=False)
    year = paper_entry.get("year")
    source_filename = paper_entry.get("source_filename")
    extracted_text = paper_entry.get("extracted_text")
    page_count = paper_entry.get("page_count")

    with conn:
        conn.execute(
            """
            INSERT INTO paper (
                id,
                title,
                authors_json,
                year,
                source_filename,
                extracted_text,
                page_count
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title = COALESCE(NULLIF(excluded.title, ''), paper.title),
                authors_json = CASE
                    WHEN excluded.authors_json != '[]' THEN excluded.authors_json
                    ELSE paper.authors_json
                END,
                year = COALESCE(excluded.year, paper.year),
                source_filename = COALESCE(excluded.source_filename, paper.source_filename),
                extracted_text = COALESCE(excluded.extracted_text, paper.extracted_text),
                page_count = COALESCE(excluded.page_count, paper.page_count)
            """,
            (
                pid,
                title,
                authors_json,
                year,
                source_filename,
                extracted_text,
                page_count,
            ),
        )
    return pid

def list_papers(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute("""
        SELECT id, title, authors_json, year, source_filename, page_count, created_at
        FROM paper
        ORDER BY created_at DESC
        """).fetchall()

    out: list[dict] = []
    for r in rows:
        d = dict(r)
        d["authors"] = json.loads(d.pop("authors_json") or "[]")
        out.append(d)
    return out