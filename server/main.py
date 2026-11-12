import asyncio
import json
from typing import Dict, List

from fastapi import FastAPI, Form, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from fastapi.responses import StreamingResponse
from langchain_core import prompts
from langchain_core.prompts import ChatPromptTemplate
from langchain_ollama import ChatOllama

from features.knowledge_graphs.graphs import PROCESSED_PAPERS_DB, GraphLink, GraphNode, GraphResponse
from schemas.LiteratureReviewType import PROMPTS, ReviewType
from schemas.PaperDetails import PaperAnalysis
from utils.PDFExtractor import extract_text_from_pdf_bytes
from utils.PDFReader import _read_pdf


app = FastAPI(
    title="Nekolabs API",
    description="Extracts structured entities from academic papers for knowledge graph ingestion."
)

# update this for more security!!!
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pipeline
llm = ChatOllama(model="qwen2.5:7b", temperature=0.0)
structured_llm = llm.with_structured_output(PaperAnalysis)

# MARK: - Endpoints
# run extraction from LLM -> actual just one model
@app.post("/extract")
async def extract_paper_stream(
    file: UploadFile = File(...),
    review_type: ReviewType = Form(ReviewType.INVESTIGATIVE)
):
    pdf_bytes = await _read_pdf(file)
    filename = file.filename or "unknown_paper.pdf"

    async def event_generator():
        try:
            yield f"data: {json.dumps({'status': 'progress', 'message': f'Parsing PDF for {review_type.value} review...'})}\n\n"
            await asyncio.sleep(0.1)
            
            extracted_text = extract_text_from_pdf_bytes(pdf_bytes, max_pages=6)
            if not extracted_text:
                yield f"data: {json.dumps({'status': 'error', 'message': 'Could not extract readable text from PDF.'})}\n\n"
                return

            yield f"data: {json.dumps({'status': 'progress', 'message': 'Running local LLM structured extraction...'})}\n\n"
            # customized prompts for review type
            custom_prompt = ChatPromptTemplate.from_messages([
                ("system", f"Act as my research assistant. {PROMPTS[review_type]}"),
                ("user", f"Extracted Paper Content with selected literature review type {review_type.value}:\n\n{{paper_text}}")
            ])
            dynamic_chain = custom_prompt | structured_llm
            
            result = await dynamic_chain.ainvoke({"paper_text": extracted_text})
            
            # added to graph
            paper_entry = {
                "id": filename,
                "data": result.dict()
            }
            # Remove se já existir e adiciona o mais recente
            global PROCESSED_PAPERS_DB
            PROCESSED_PAPERS_DB = [p for p in PROCESSED_PAPERS_DB if p["id"] != filename]
            PROCESSED_PAPERS_DB.append(paper_entry)
            
            yield f"data: {json.dumps({'status': 'complete', 'data': result.dict()})}\n\n"

        except HTTPException as he:
            yield f"data: {json.dumps({'status': 'error', 'message': he.detail})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'status': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")

# Update your streaming extraction endpoint to save the result into the DB upon completion:
# (Inside your event_generator() when status == 'complete')
# PROCESSED_PAPERS_DB.append({"id": file.filename, "data": result.dict()})
@app.get("/graph", response_model=GraphResponse)
async def get_knowledge_graph():
    """
    Analyzes all stored papers and builds an interactive knowledge graph 
    based on shared datasets, methodologies, and citations.
    """
    nodes_map: Dict[str, GraphNode] = {}
    links: List[GraphLink] = []

    for paper in PROCESSED_PAPERS_DB:
        paper_id = paper["id"]
        paper_author=paper["author"]
        data = paper["data"]
        paper_title = data.get("title") or paper_id

        # 1. Add Paper Node
        nodes_map[paper_id] = GraphNode(id=paper_id, name=paper_title, group="paper", author=paper_author)

        # 2. Add Dataset Nodes & Links
        for dataset in data.get("datasets_used", []):
            ds_id = f"dataset_{dataset.lower().replace(' ', '_')}"
            if ds_id not in nodes_map:
                nodes_map[ds_id] = GraphNode(id=ds_id, name=dataset, group="dataset")
            links.append(GraphLink(source=paper_id, target=ds_id, relation="uses_dataset"))

        # 3. Add Methodology Nodes & Links
        method = data.get("core_methodology")
        if method:
            # Shorten method string for clean node labels
            method_label = method[:30] + "..." if len(method) > 30 else method
            m_id = f"method_{method_label.lower().replace(' ', '_')}"
            if m_id not in nodes_map:
                nodes_map[m_id] = GraphNode(id=m_id, name=method_label, group="methodology")
            links.append(GraphLink(source=paper_id, target=m_id, relation="employs_method"))

        # 4. Add Referenced Foundational Work Links
        for ref in data.get("referenced_foundational_work", []):
            ref_id = f"ref_{ref.lower().replace(' ', '_')}"
            if ref_id not in nodes_map:
                nodes_map[ref_id] = GraphNode(id=ref_id, name=ref, group="reference")
            links.append(GraphLink(source=paper_id, target=ref_id, relation="builds_upon"))

    return GraphResponse(
        nodes=list(nodes_map.values()),
        links=links
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)