from fastapi import APIRouter, Depends, HTTPException
from database.deps import Conn
from services import chat_store
from schemas.HistoryReponseType import ChatThread

router = APIRouter()

@router.get("/history")
def list_chat_threads(conn: Conn, include_archived: bool = False):
    return chat_store.get_threads(conn, include_archived=include_archived)

@router.get("/history/{thread_id}", response_model=ChatThread)
async def get_chat_thread(
    thread_id: int,
    conn: Conn,
):
    try:
        return chat_store.get_thread(conn, thread_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="thread não encontrada")
