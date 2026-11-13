
from fastapi import APIRouter

from features.knowledge_graphs.graphs import GraphResponse
from services.knowledge_graph_service import build_knowledge_graph


router = APIRouter()


@router.get("/graph", response_model=GraphResponse)
async def get_knowledge_graph():
    return build_knowledge_graph()
