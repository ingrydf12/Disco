import sqlite3
from core.repositories.paper_repository import upsert_paper, list_papers

def save_paper(conn: sqlite3.Connection, paper_entry: dict) -> int:
    return upsert_paper(conn, paper_entry)

def get_processed_papers(conn: sqlite3.Connection) -> list[dict]:
    return list_papers(conn)