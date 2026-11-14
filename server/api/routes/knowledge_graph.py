from fastapi import APIRouter

from features.knowledge_graphs.graphs import GraphResponse
from services.knowledge_graph_service import build_knowledge_graph
from database.deps import Conn

router = APIRouter()

@router.get("/graph")
def get_knowledge_graph(conn: Conn):
    return build_knowledge_graph(conn)