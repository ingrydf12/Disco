import os
import sqlite3

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.extraction import router as extraction_router
from api.routes.knowledge_graph import router as graph_router


app = FastAPI(
    title="Nekolabs API",
    description="Extracts structured entities from academic papers for knowledge graph ingestion."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(extraction_router)
app.include_router(graph_router)

DB_PATH = os.environ.get("NEKO_DB", "database/nekolabs.db")
PORT = int(os.environ.get("NEKO_PORT", "8000"))

conn = sqlite3.connect(DB_PATH)
conn.execute("PRAGMA journal_mode=WAL")
conn.execute("PRAGMA foreign_keys=ON")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )
