from fastapi import APIRouter, HTTPException
from database.deps import Conn
from schemas.HistoryReponseType import ChatThread, CreateThreadRequest
from services import chat_store

router = APIRouter()

@router.get("/history")
def list_chat_threads(conn: Conn, include_archived: bool = False):
    return chat_store.get_threads(conn, include_archived=include_archived)

@router.post("/history")
def create_chat_thread(payload: CreateThreadRequest, conn: Conn):
    return chat_store.new_thread(
        conn,
        title=payload.title,
        review_type=payload.review_type,
        meta=payload.meta,
    )

@router.get("/history/{thread_id}", response_model=ChatThread)
def get_chat_thread(
    thread_id: int,
    conn: Conn,
):
    try:
        return chat_store.get_thread(conn, thread_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Thread não existe ou não encontrada") from exc