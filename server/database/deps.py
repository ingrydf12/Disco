from typing import Annotated, Iterator
import sqlite3
from fastapi import Depends
from database.db import connect

# DB.ARCH: generico para puxar conexao com as request do aplicativo e conexao com o banco
# caso precise salvar algo
def get_conn() -> Iterator[sqlite3.Connection]:
    conn = connect()
    try:
        yield conn
    finally:
        conn.close()

Conn = Annotated[sqlite3.Connection, Depends(get_conn)]
