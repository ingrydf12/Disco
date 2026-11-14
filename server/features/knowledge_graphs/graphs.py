from typing import List
from pydantic import BaseModel

class GraphNode(BaseModel):
    id: str
    name: str
    group: str
class GraphLink(BaseModel):
    source: str
    target: str
    relation: str

class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    links: List[GraphLink]