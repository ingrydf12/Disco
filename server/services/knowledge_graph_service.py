from typing import Dict, List
import sqlite3

from features.knowledge_graphs.graphs import (
    GraphLink,
    GraphNode,
    GraphResponse,
)
from core.repositories.paper_repository import list_papers, load_analysis


def build_knowledge_graph(conn: sqlite3.Connection) -> GraphResponse:
    nodes_map: Dict[str, GraphNode] = {}
    links: List[GraphLink] = []

    papers = list_papers(conn)

    for paper in papers:
        paper_id = paper["id"]
        paper_author = ", ".join(paper.get("authors") or []) or "Unknown"
        paper_title = paper.get("title") or paper_id

        row = conn.execute(
            "SELECT id, review_type FROM analysis_run WHERE paper_id = ? ORDER BY id DESC LIMIT 1",
            (paper_id,),
        ).fetchone()

        analysis_data: dict = {}
        review_type_value: str | None = None
        if row is not None:
            review_type_value = row["review_type"]
            try:
                analysis = load_analysis(conn, row["id"])
                analysis_data = analysis.model_dump()
            except KeyError:
                pass

        nodes_map[paper_id] = GraphNode(
            id=paper_id,
            name=paper_title,
            group="paper",
            author=paper_author,
            review_type=review_type_value,
            title=paper_title,
            authors=paper.get("authors") or [],
            core_methodology=analysis_data.get("core_methodology"),
            datasets_used=analysis_data.get("datasets_used") or [],
            main_findings=analysis_data.get("main_findings") or [],
            limitations=analysis_data.get("limitations") or [],
            referenced_foundational_work=analysis_data.get(
                "referenced_foundational_work"
            )
            or [],
        )

        # Dataset nodes & links
        for dataset in analysis_data.get("datasets_used", []) or []:
            ds_id = f"dataset_{dataset.lower().replace(' ', '_')}"
            if ds_id not in nodes_map:
                nodes_map[ds_id] = GraphNode(id=ds_id, name=dataset, group="dataset")
            links.append(
                GraphLink(source=paper_id, target=ds_id, relation="uses_dataset")
            )

        # Methodology node & links
        method = analysis_data.get("core_methodology")
        if isinstance(method, list):
            method = method[0] if method else None
        if isinstance(method, str) and method.strip() and method != "Not reported":
            method_label = method
            method_id = f"method_{method_label.lower().replace(' ', '_')[:80]}" 
            if method_id not in nodes_map:
                nodes_map[method_id] = GraphNode(
                    id=method_id,
                    name=method_label,
                    group="methodology",
                    core_methodology=method,
                )
            links.append(
                GraphLink(source=paper_id, target=method_id, relation="employs_method")
            )

        # Refs
        for ref in analysis_data.get("referenced_foundational_work", []) or []:
            ref_id = f"ref_{ref.lower().replace(' ', '_')}"
            if ref_id not in nodes_map:
                nodes_map[ref_id] = GraphNode(id=ref_id, name=ref, group="reference")
            links.append(
                GraphLink(source=paper_id, target=ref_id, relation="builds_upon")
            )

    return GraphResponse(nodes=list(nodes_map.values()), links=links)
