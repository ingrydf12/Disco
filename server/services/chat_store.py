import sqlite3
from typing import Any, Optional
from core.repositories import chat_history_repository
from schemas.LiteratureReviewType import ReviewType


def get_threads(conn: sqlite3.Connection, include_archived: bool = False):
    return chat_history_repository.list_threads(conn, include_archived=include_archived)


def get_thread(conn: sqlite3.Connection, thread_id: int):
    return chat_history_repository.load_thread(conn, thread_id)


def new_thread(
    conn: sqlite3.Connection,
    title: Optional[str] = None,
    review_type: ReviewType = ReviewType.NARRATIVE,
    meta: Optional[dict[str, Any]] = None,
):
    return chat_history_repository.create_thread(
        conn,
        title=title,
        review_type=review_type,
        meta=meta,
    )

def rename_thread(conn, thread_id: int, title: str):
    return chat_history_repository.rename_thread(conn, thread_id, title)

def delete_thread(conn, thread_id: int):
    return chat_history_repository.delete_thread(conn, thread_id)
