import sqlite3
from core.paths import migrations_dir

def _split_sql(sql: str) -> list[str]:
    return [s.strip() for s in sql.split(";") if s.strip()]

def migrate(conn: sqlite3.Connection) -> None:
    cur = conn.cursor()
    current = cur.execute("PRAGMA user_version").fetchone()[0]

    files = sorted(
        migrations_dir().glob("*.sql"),
        key=lambda p: int(p.name.split("_", 1)[0]),
    )

    for sql_file in files:
        version = int(sql_file.name.split("_", 1)[0])
        if version <= current:
            continue

        sql = sql_file.read_text(encoding="utf-8")
        try:
            with conn:
                for stmt in _split_sql(sql):
                    conn.execute(stmt)
                conn.execute(f"PRAGMA user_version = {version}")
        except Exception as exc:
            raise RuntimeError(f"migration {sql_file.name} failed: {exc}") from exc
        current = version


def init_db(db_path=None) -> sqlite3.Connection:
    from database.db import connect

    conn = connect(db_path)
    try:
        migrate(conn)
    except Exception:
        conn.close()
        raise
    return conn
