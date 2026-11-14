import sqlite3
from database.deps import Conn
from typing import Optional

def create_thread(conn: Conn, title: Optional[str] = None) -> int:
    with conn:
        cur = conn.execute("INSERT INTO chat_thread(title) VALUES (?)", (title,))
    return cur.lastrowid


def append_message(conn: Conn, thread_id: int, msg) -> int:
    with conn:
        cur = conn.execute(
            """INSERT INTO chat_message
               (thread_id, role, content, model, prompt_tokens,
                completion_tokens, tool_name, tool_call_id)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                thread_id,
                msg.role,
                msg.content,
                msg.model,
                msg.prompt_tokens,
                msg.completion_tokens,
                msg.tool_name,
                msg.tool_call_id,
            ),
        )
        conn.execute(
            "UPDATE chat_thread SET updated_at = datetime('now') WHERE id = ?",
            (thread_id,),
        )
    return cur.lastrowid


def load_thread(conn: Conn, thread_id: int):
    from schemas.HistoryReponseType import (
        ChatThread,
        ChatMessage,
    )

    row = conn.execute(
        "SELECT * FROM chat_thread WHERE id = ?", (thread_id,)
    ).fetchone()
    if row is None:
        raise KeyError(f"thread {thread_id} não encontrada")

    msgs = [
        ChatMessage(
            id=m["id"],
            role=m["role"],
            content=m["content"],
            model=m["model"],
            prompt_tokens=m["prompt_tokens"],
            completion_tokens=m["completion_tokens"],
            tool_name=m["tool_name"],
            tool_call_id=m["tool_call_id"],
            created_at=m["created_at"],
        )
        for m in conn.execute(
            "SELECT * FROM chat_message WHERE thread_id = ? ORDER BY id",
            (thread_id,),
        )
    ]
    return ChatThread(
        id=row["id"],
        title=row["title"],
        archived=bool(row["archived"]),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
        messages=msgs,
    )


def list_threads(
    conn: sqlite3.Connection, include_archived: bool = False
) -> list[dict]:
    if not isinstance(conn, sqlite3.Connection):
        raise TypeError(
            f"list_threads espera sqlite3.Connection, recebeu {type(conn).__name__}"
        )
    q = "SELECT id, title, created_at, updated_at, archived FROM chat_thread"
    if not include_archived:
        q += " WHERE archived = 0"
    q += " ORDER BY updated_at DESC"
    return [dict(r) for r in conn.execute(q)]


def link_paper(
    conn: sqlite3.Connection,
    thread_id: int,
    paper_id: str,
    run_id: Optional[int] = None,
) -> None:
    with conn:
        conn.execute(
            "INSERT OR IGNORE INTO chat_thread_paper(thread_id, paper_id, run_id) "
            "VALUES (?, ?, ?)",
            (thread_id, paper_id, run_id),
        )
