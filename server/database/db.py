import sqlite3
from pathlib import Path
from core.paths import DB_PATH

_INITIALIZED_PATHS: set[str] = set()

def connect(db_path: str | Path | None = None) -> sqlite3.Connection:
    target = Path(db_path) if db_path is not None else Path(DB_PATH)
    target_key = str(target)

    if target_key != ":memory:":
        target.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(target_key, timeout=5.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row

    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA synchronous = NORMAL;")

    if target_key not in _INITIALIZED_PATHS:
        conn.execute("PRAGMA journal_mode = WAL;")
        _INITIALIZED_PATHS.add(target_key)

    return conn