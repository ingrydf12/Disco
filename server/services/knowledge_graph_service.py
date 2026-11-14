
from typing import Dict, List

from features.knowledge_graphs.graphs import (
    GraphLink,
    GraphNode,
    GraphResponse
)

from services.paper_store import get_processed_papers


def build_knowledge_graph() -> GraphResponse:
    nodes_map: Dict[str, GraphNode] = {}
    links: List[GraphLink] = []

    papers = get_processed_papers()

    for paper in papers:
        paper_id = paper["id"]
        paper_author = paper.get("author", "Unknown")
        data = paper["data"]

        paper_title = data.get("title") or paper_id

        # Paper Node
        nodes_map[paper_id] = GraphNode(
            id=paper_id,
            name=paper_title,
            group="paper",
            author=paper_author
        )

        # Dataset Nodes & Links
        for dataset in data.get("datasets_used", []):
            ds_id = f"dataset_{dataset.lower().replace(' ', '_')}"

            if ds_id not in nodes_map:
                nodes_map[ds_id] = GraphNode(
                    id=ds_id,
                    name=dataset,
                    group="dataset"
                )

            links.append(
                GraphLink(
                    source=paper_id,
                    target=ds_id,
                    relation="uses_dataset"
                )
            )

        # Methodology Nodes & Links
        method = data.get("core_methodology")
        if isinstance(method, list):
            method = method[0] if method else None
        if isinstance(method, str) and method.strip() and method != "Not reported":
            method_label = (
                method[:30] + "..."
                if len(method) > 30
                else method
            )

            method_id = f"method_{method_label.lower().replace(' ', '_')}"

            if method_id not in nodes_map:
                nodes_map[method_id] = GraphNode(
                    id=method_id,
                    name=method_label,
                    group="methodology"
                )

            links.append(
                GraphLink(
                    source=paper_id,
                    target=method_id,
                    relation="employs_method"
                )
            )

        # Refs
        for ref in data.get("referenced_foundational_work", []):
            ref_id = f"ref_{ref.lower().replace(' ', '_')}"

            if ref_id not in nodes_map:
                nodes_map[ref_id] = GraphNode(
                    id=ref_id,
                    name=ref,
                    group="reference"
                )

            links.append(
                GraphLink(
                    source=paper_id,
                    target=ref_id,
                    relation="builds_upon"
                )
            )

    return GraphResponse(
        nodes=list(nodes_map.values()),
        links=links
    )
