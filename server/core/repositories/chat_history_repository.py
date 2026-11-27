import json
import sqlite3
from typing import Any, Optional

from schemas.HistoryReponseType import ChatMessage
from schemas.LiteratureReviewType import ReviewType

_SELECT_THREAD_SUMMARY = """
    SELECT
        t.id,
        t.title,
        t.review_type,
        t.archived,
        t.created_at,
        t.updated_at,
        COUNT(ctp.paper_id) AS paper_count
    FROM chat_thread t
    LEFT JOIN chat_thread_paper ctp ON ctp.thread_id = t.id
"""


def _serialize_thread_row(row: sqlite3.Row) -> dict[str, Any]:
    item = dict(row)
    item["archived"] = bool(item["archived"])
    return item


def _fetch_thread_summary(
    conn: sqlite3.Connection,
    thread_id: int,
) -> dict[str, Any]:
    row = conn.execute(
        f"""
        {_SELECT_THREAD_SUMMARY}
        WHERE t.id = ?
        GROUP BY t.id
        """,
        (thread_id,),
    ).fetchone()
    if row is None:
        raise KeyError(f"thread {thread_id} não encontrada")
    return _serialize_thread_row(row)


def create_thread(
    conn: sqlite3.Connection,
    title: Optional[str] = None,
    review_type: ReviewType = ReviewType.NARRATIVE,
    meta: Optional[dict[str, Any]] = None,
) -> dict[str, Any]:
    meta_json = json.dumps(meta or {}, ensure_ascii=False)
    with conn:
        cur = conn.execute(
            """
            INSERT INTO chat_thread (title, review_type, meta_json)
            VALUES (?, ?, ?)
            """,
            (title, review_type.value, meta_json),
        )
        thread_id = int(cur.lastrowid)

    return _fetch_thread_summary(conn, thread_id)


def append_message(
    conn: sqlite3.Connection,
    thread_id: int,
    msg: ChatMessage,
) -> int:
    with conn:
        cur = conn.execute(
            """
            INSERT INTO chat_message (
                thread_id,
                role,
                content,
                model,
                prompt_tokens,
                completion_tokens,
                latency_ms,
                from_cache,
                tool_name,
                tool_call_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                thread_id,
                msg.role,
                msg.content,
                msg.model,
                msg.prompt_tokens,
                msg.completion_tokens,
                getattr(msg, "latency_ms", None),
                int(bool(getattr(msg, "from_cache", False))),
                msg.tool_name,
                msg.tool_call_id,
            ),
        )
    return int(cur.lastrowid)


def load_thread(conn: sqlite3.Connection, thread_id: int) -> dict[str, Any]:
    row = conn.execute(
        "SELECT * FROM chat_thread WHERE id = ?",
        (thread_id,),
    ).fetchone()
    if row is None:
        raise KeyError(f"thread {thread_id} não encontrada")

    msgs = [
        dict(m)
        for m in conn.execute(
            "SELECT * FROM chat_message WHERE thread_id = ? ORDER BY id ASC",
            (thread_id,),
        )
    ]

    paper_rows = conn.execute(
        """
        SELECT
            ctp.paper_id AS paper_id,
            p.title AS paper_title,
            p.year AS paper_year,
            p.authors_json AS paper_authors_json,
            p.source_filename AS source_filename,
            ctp.added_at AS added_at,
            COALESCE(ar.review_type, latest_ar.review_type, ?) AS review_type,
            COALESCE(ar.model, latest_ar.model) AS model,
            COALESCE(ar.result_json, latest_ar.result_json) AS result_json
        FROM chat_thread_paper ctp
        LEFT JOIN paper p ON p.id = ctp.paper_id
        LEFT JOIN analysis_run ar ON ar.id = ctp.run_id
        LEFT JOIN analysis_run latest_ar ON ctp.run_id IS NULL AND latest_ar.id = (
            SELECT id
            FROM analysis_run
            WHERE paper_id = ctp.paper_id AND status = 'ok'
            ORDER BY id DESC
            LIMIT 1
        )
        WHERE ctp.thread_id = ?
        ORDER BY ctp.added_at DESC
        """,
        (row["review_type"], thread_id),
    ).fetchall()

    papers_summary: list[dict[str, Any]] = []
    for pr in paper_rows:
        analysis_data = json.loads(pr["result_json"]) if pr["result_json"] else {}
        stored_authors = (
            json.loads(pr["paper_authors_json"]) if pr["paper_authors_json"] else []
        )

        papers_summary.append(
            {
                "paper_id": pr["paper_id"],
                "title": (
                    pr["paper_title"]
                    or analysis_data.get("title")
                    or pr["source_filename"]
                    or f"Artigo {pr['paper_id'][:8]}"
                ),
                "year": pr["paper_year"] or analysis_data.get("year"),
                "authors": stored_authors or analysis_data.get("authors", []),
                "review_type": pr["review_type"],
                "model": pr["model"],
                "added_at": pr["added_at"],
                "analysis": analysis_data,
            }
        )

    return {
        "id": row["id"],
        "title": row["title"],
        "review_type": row["review_type"],
        "archived": bool(row["archived"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "messages": msgs,
        "meta": json.loads(row["meta_json"]) if row["meta_json"] else {},
        "paper_ids": [p["paper_id"] for p in papers_summary],
        "papers": papers_summary,
    }


def list_threads(
    conn: sqlite3.Connection,
    include_archived: bool = False,
) -> list[dict[str, Any]]:
    where_clause = "" if include_archived else "WHERE t.archived = 0"
    rows = conn.execute(f"""
        {_SELECT_THREAD_SUMMARY}
        {where_clause}
        GROUP BY t.id
        ORDER BY t.updated_at DESC, t.id DESC
        """).fetchall()
    return [_serialize_thread_row(r) for r in rows]


def link_paper(
    conn: sqlite3.Connection,
    thread_id: int,
    paper_id: str,
    run_id: Optional[int] = None,
) -> None:
    resolved_run_id = run_id
    if resolved_run_id is None:
        latest = conn.execute(
            """
            SELECT id
            FROM analysis_run
            WHERE paper_id = ? AND status = 'ok'
            ORDER BY id DESC
            LIMIT 1
            """,
            (paper_id,),
        ).fetchone()
        if latest is not None:
            resolved_run_id = int(latest["id"])

    with conn:
        conn.execute(
            """
            INSERT INTO chat_thread_paper (thread_id, paper_id, run_id)
            VALUES (?, ?, ?)
            ON CONFLICT(thread_id, paper_id) DO UPDATE SET
                run_id = COALESCE(excluded.run_id, chat_thread_paper.run_id),
                added_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            """,
            (thread_id, paper_id, resolved_run_id),
        )


def rename_thread(
    conn: sqlite3.Connection,
    thread_id: int,
    title: str,
) -> dict[str, Any]:
    clean_title = title.strip()
    if not clean_title:
        raise ValueError("O título do grupo não pode ser vazio.")

    with conn:
        cur = conn.execute(
            """
            UPDATE chat_thread
            SET title = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            WHERE id = ?
            """,
            (clean_title, thread_id),
        )
        if cur.rowcount == 0:
            raise KeyError(f"thread {thread_id} não encontrada")

    return _fetch_thread_summary(conn, thread_id)


def delete_thread(
    conn: sqlite3.Connection,
    thread_id: int,
) -> None:
    with conn:
        cur = conn.execute(
            "DELETE FROM chat_thread WHERE id = ?",
            (thread_id,),
        )
        if cur.rowcount == 0:
            raise KeyError(f"thread {thread_id} não encontrada")
