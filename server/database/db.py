import sqlite3
from core.paths import DB_PATH

_INIT_DONE = False

def connect(db_path=None) -> sqlite3.Connection:
    global _INIT_DONE
    conn = sqlite3.connect(db_path or DB_PATH, timeout=5.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    if not _INIT_DONE:
        conn.execute("PRAGMA journal_mode = WAL")
        _INIT_DONE = True
    return conn