import sqlite3
from features.knowledge_graphs.graphs import GraphResponse, GraphNode, GraphLink

ENTITY_GROUP_MAP = {
    "dataset": "dataset",
    "foundational_work": "reference",
    "concept": "concept",
    "author": "author",
}

ENTITY_RELATION_MAP = {
    "dataset": "uses_dataset",
    "foundational_work": "cites",
    "concept": "explores_concept",
    "author": "authored_by",
}

def build_knowledge_graph(
    conn: sqlite3.Connection,
    thread_id: int | None = None,
) -> GraphResponse:
    if thread_id is not None:
        papers = conn.execute(
            """
            SELECT p.id, p.title
            FROM paper p
            JOIN chat_thread_paper ctp ON ctp.paper_id = p.id
            WHERE ctp.thread_id = ?
            """,
            (thread_id,),
        ).fetchall()

        entities = conn.execute(
            """
            SELECT DISTINCT e.paper_id, e.entity_type, e.normalized_value, e.display_value
            FROM paper_graph_entity e
            JOIN chat_thread_paper ctp ON ctp.paper_id = e.paper_id
            WHERE ctp.thread_id = ?
            """,
            (thread_id,),
        ).fetchall()
    else:
        papers = conn.execute("SELECT id, title FROM paper").fetchall()
        entities = conn.execute("""
            SELECT DISTINCT paper_id, entity_type, normalized_value, display_value
            FROM paper_graph_entity
            """).fetchall()

    nodes_map: dict[str, GraphNode] = {}
    links: list[GraphLink] = []

    for row in papers:
        paper_id = row["id"]
        nodes_map[paper_id] = GraphNode(
            id=paper_id,
            name=row["title"] or f"Artigo {paper_id[:8]}",
            group="paper",
        )

    for row in entities:
        e_type = row["entity_type"]
        group = ENTITY_GROUP_MAP.get(e_type, e_type)
        relation = ENTITY_RELATION_MAP.get(e_type, "related_to")
        entity_node_id = f"{group}:{row['normalized_value']}"

        if entity_node_id not in nodes_map:
            nodes_map[entity_node_id] = GraphNode(
                id=entity_node_id,
                name=row["display_value"],
                group=group,
            )

        links.append(
            GraphLink(
                source=row["paper_id"],
                target=entity_node_id,
                relation=relation,
            )
        )

    return GraphResponse(nodes=list(nodes_map.values()), links=links)
