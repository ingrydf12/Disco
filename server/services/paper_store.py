from features.knowledge_graphs import graphs

def save_paper(paper_entry: dict) -> None:
    database = graphs.PROCESSED_PAPERS_DB

    database[:] = [
        paper for paper in database
        if paper["id"] != paper_entry["id"]
    ]

    database.append(paper_entry)

def get_processed_papers() -> list[dict]:
    return list(graphs.PROCESSED_PAPERS_DB)