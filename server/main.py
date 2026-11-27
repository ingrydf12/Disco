import os
import sys
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes.extraction import router as extraction_router
from api.routes.knowledge_graph import router as graph_router
from api.routes.history import router as history_router
from api.routes.ollama_verify import router as verify_api_router

from database.db import connect
from database.migrations import migrate

app = FastAPI(
    title="Disco",
    description="Sua aplicação de revisão de literatura integrada com IA Local para visualização de conexões, apoio sistemático e acadêmico de baixo custo.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(verify_api_router)
app.include_router(extraction_router)
app.include_router(graph_router)
app.include_router(history_router)

conn = connect()
migrate(conn)

if __name__ == "__main__":
    is_frozen = getattr(sys, "frozen", False)
    port = int(os.getenv("DISCO_PORT", "8000"))

    if is_frozen:
        # prod
        uvicorn.run(
            app,
            host="127.0.0.1",
            port=port,
            log_level="warning",
        )
    else:
        # dev: reload only when explicitly asked, and watch ONLY source files
        use_reload = os.getenv("DISCO_RELOAD") == "1"
        uvicorn.run(
            "main:app",
            host="127.0.0.1",
            port=port,
            reload=use_reload,
            reload_dirs=[os.path.dirname(os.path.abspath(__file__))],
            reload_includes=["*.py"],
        )
