from typing import Optional
from fastapi import APIRouter

from features.knowledge_graphs.graphs import GraphResponse
from services.knowledge_graph_service import build_knowledge_graph
from database.deps import Conn

router = APIRouter()

@router.get("/graph", response_model=GraphResponse)
def get_knowledge_graph(
    conn: Conn,
    thread_id: Optional[int] = None,
):
    return build_knowledge_graph(conn, thread_id=thread_id)