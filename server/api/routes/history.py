from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from database.deps import Conn
from schemas.HistoryReponseType import ChatThread, CreateThreadRequest
from services import chat_store

router = APIRouter()

class RenameThreadRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)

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
        raise HTTPException(
            status_code=404, detail="Thread não existe ou não encontrada"
        ) from exc

@router.patch("/history/{thread_id}")
def update_chat_thread_title(
    thread_id: int,
    payload: RenameThreadRequest,
    conn: Conn,
):
    try:
        return chat_store.rename_thread(conn, thread_id, payload.title)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except KeyError as exc:
        raise HTTPException(
            status_code=404, detail="Thread não existe ou não encontrada"
        ) from exc

@router.delete("/history/{thread_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chat_thread(
    thread_id: int,
    conn: Conn,
):
    try:
        chat_store.delete_thread(conn, thread_id)
    except KeyError as exc:
        raise HTTPException(
            status_code=404, detail="Thread não existe ou não encontrada"
        ) from exc