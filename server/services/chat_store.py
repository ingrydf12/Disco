import sqlite3

from schemas.HistoryReponseType import ChatThread, ChatMessage
from core import repositories as repo

def save_thread(conn: sqlite3.Connection, thread: ChatThread) -> int:
    return repo.create_thread(conn, title=thread.title)

def save_message(conn: sqlite3.Connection, thread_id: int, msg: ChatMessage) -> int:
    return repo.append_message(conn, thread_id, msg)

def get_thread(conn: sqlite3.Connection, thread_id: int) -> ChatThread:
    return repo.load_thread(conn, thread_id)

def get_threads(conn: sqlite3.Connection, include_archived: bool = False) -> list[dict]:
    return repo.list_threads(conn, include_archived=include_archived)

def link_paper(
    conn: sqlite3.Connection,
    thread_id: int,
    paper_id: int,
    run_id: int | None = None,
) -> None:
    return repo.link_paper(conn, thread_id, paper_id, run_id)