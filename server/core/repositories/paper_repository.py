import json
import hashlib
import sqlite3
from database.deps import Conn
from typing import Optional

from schemas.LiteratureReviewType import SCHEMAS, ReviewType
from schemas.PaperDetails import PaperAnalysis

def schema_hash(review_type: ReviewType) -> str:
    schema = SCHEMAS[review_type]
    payload = {
        "review_type": review_type.name,
        "fields": {
            name: {
                "kind": spec.kind,
                "candidates": list(spec.candidates),
            }
            for name, spec in schema.fields.items()
        },
    }
    return hashlib.sha256(
        json.dumps(payload, sort_keys=True, ensure_ascii=False).encode()
    ).hexdigest()

def persist_analysis(
    conn: sqlite3.Connection,
    paper: PaperAnalysis,
    review_type: ReviewType,
    *,
    paper_id: str,
    app_version: Optional[str] = None,
    model: Optional[str] = None,
    prompt_version: Optional[str] = None,
    status: str = "ok",
    error_message: Optional[str] = None,
) -> int:
    schema = SCHEMAS[review_type]

    with conn:
        cur = conn.execute(
            """INSERT INTO analysis_run
               (paper_id, review_type, schema_hash, app_version,
                model, prompt_version, status, error_message, finished_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))""",
            (paper_id, review_type.value, schema_hash(review_type),
             app_version, model, prompt_version, status, error_message),
        )
        run_id = cur.lastrowid

        for logical, spec in schema.fields.items():
            value = getattr(paper, logical, None)
            if value is None:
                continue
            conn.execute(
                """INSERT INTO analysis_field
                   (run_id, logical_name, value_json)
                   VALUES (?, ?, ?)""",
                (run_id, logical, json.dumps(value, ensure_ascii=False)),
            )
    return run_id

def append_raw_log(
    conn: sqlite3.Connection, run_id: int,
    raw_request: str, raw_response: str,
) -> None:
    with conn:
        conn.execute(
            "INSERT INTO analysis_raw_log(run_id, raw_request, raw_response) "
            "VALUES (?, ?, ?)",
            (run_id, raw_request, raw_response),
        )


def load_analysis(conn: sqlite3.Connection, run_id: int) -> PaperAnalysis:
    row = conn.execute(
        "SELECT review_type FROM analysis_run WHERE id = ?", (run_id,)
    ).fetchone()
    if row is None:
        raise KeyError(f"run {run_id} não encontrado")
    review_type = ReviewType(row["review_type"])

    fields = conn.execute(
        "SELECT logical_name, value_json FROM analysis_field WHERE run_id = ?",
        (run_id,),
    ).fetchall()

    data: dict = {}
    for f in fields:
        if f["value_json"] is not None:
            data[f["logical_name"]] = json.loads(f["value_json"])

    return PaperAnalysis(**data)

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
    authors_json = json.dumps(paper_entry.get("authors", []), ensure_ascii=False)

    with conn:
        conn.execute(
            """INSERT INTO paper(id, title, authors) VALUES (?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET
                 title = excluded.title,
                 authors = excluded.authors""",
            (pid, title, authors_json),
        )
    return pid

def list_papers(conn: Conn) -> list[dict]:
    rows = conn.execute(
        "SELECT id, title, authors, created_at FROM paper ORDER BY id DESC"
    ).fetchall()

    out: list[dict] = []
    for r in rows:
        d = dict(r)
        d["authors"] = json.loads(d["authors"]) if d["authors"] else []
        out.append(d)
    return out