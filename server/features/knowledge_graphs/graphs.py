from typing import Dict, Any, List

from pydantic import BaseModel

# In-memory storage for processed papers (replace with SQLite/ChromaDB for production)
PROCESSED_PAPERS_DB: List[Dict[str, Any]] = []

class GraphNode(BaseModel):
    id: str
    name: str
    group: str  # e.g., "paper", "dataset", "methodology"
    author: str = "Unknown"

class GraphLink(BaseModel):
    source: str
    target: str
    relation: str

class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    links: List[GraphLink]