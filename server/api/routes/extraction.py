import asyncio
import json
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import StreamingResponse
import httpx
import os

from core.repositories.chat_history_repository import link_paper
from core.repositories.paper_repository import (
    get_cached_analysis,
    persist_analysis,
)
from database.deps import Conn
from schemas.LiteratureReviewType import ReviewType
from schemas.PaperDetails import PaperAnalysis
from services.extraction_service import extract_paper
from services.normalize_models import _is_empty, _normalize_paper
from services.paper_store import save_paper
from utils.PDFExtractor import extract_text_from_pdf_bytes
from utils.PDFReader import _read_pdf

router = APIRouter()


def _as_dict(obj) -> dict:
    if isinstance(obj, dict):
        return obj
    if hasattr(obj, "model_dump"):
        return obj.model_dump()
    if hasattr(obj, "dict"):
        return obj.dict()
    raise TypeError(f"extract_paper retornou {type(obj)!r}; esperado dict ou Pydantic")


def format_sse(data: dict) -> str:
    return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.post("/extract")
async def extract_paper_stream(
    request: Request,
    conn: Conn,
    file: UploadFile = File(...),
    review_type: ReviewType = Form(ReviewType.INTEGRATIVE),
    thread_id: Optional[int] = Form(default=None),
    model: Optional[str] = Form(default=None),
    max_pages: int = Form(8), 
    force_refresh: bool = Form(default=False),
):
    selected_model = (model or "").strip() or os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
    filename = file.filename or "unknown_paper.pdf"

    async def event_generator():
        try:
            yield format_sse({"status": "progress", "message": "Recebendo PDF..."})

            pdf_bytes = await _read_pdf(file)

            yield format_sse(
                {
                    "status": "progress",
                    "message": f"Extraindo texto do PDF (até {max_pages} páginas)...",
                }
            )

            if await request.is_disconnected():
                return

            extracted_doc = await asyncio.to_thread(
                extract_text_from_pdf_bytes, pdf_bytes, max_pages=max_pages
            )

            if not extracted_doc.text.strip():
                yield format_sse(
                    {
                        "status": "error",
                        "message": "Não foi possível extrair texto legível do PDF.",
                    }
                )
                return

            paper_id = extracted_doc.content_hash

            if not force_refresh:
                cached_paper = get_cached_analysis(conn, paper_id, review_type)
                if cached_paper is not None:
                    yield format_sse(
                        {
                            "status": "progress",
                            "message": "Análise encontrada no cache local SQLite",
                        }
                    )
                    if thread_id is not None:
                        link_paper(conn, thread_id, paper_id)

                    yield format_sse(
                        {
                            "status": "complete",
                            "data": cached_paper.model_dump(mode="json"),
                        }
                    )
                    return

            yield format_sse(
                {
                    "status": "progress",
                    "message": (
                        f"Executando extração estruturada via IA local "
                        f"({review_type.value})..."
                    ),
                }
            )

            if await request.is_disconnected():
                return

            result, duration_ms = await extract_paper(
                extracted_text=extracted_doc.text,
                review_type=review_type,
                model_name=selected_model,
                content_hash=paper_id,
                use_cache=not force_refresh,
            )

            paper_obj = _normalize_paper(result)
            paper_dict = _as_dict(paper_obj)

            paper_dict["paper_id"] = paper_id
            paper_dict["review_type"] = review_type.value
            if not paper_dict.get("title"):
                paper_dict["title"] = filename
            if not paper_dict.get("year") and extracted_doc.metadata_year:
                paper_dict["year"] = extracted_doc.metadata_year

            if _is_empty(paper_dict):
                yield format_sse(
                    {
                        "status": "progress",
                        "message": (
                            "Aviso: poucos campos extraídos. "
                            "Verifique a qualidade do PDF ou o modelo local."
                        ),
                    }
                )

            paper_obj = PaperAnalysis.model_validate(paper_dict)
            paper_entry = {
                "id": paper_id,
                "title": paper_obj.title or filename,
                "authors": paper_obj.authors,
                "year": paper_obj.year,
                "source_filename": filename,
                "extracted_text": extracted_doc.text,
                "page_count": extracted_doc.total_pages,
                "data": paper_dict,
            }

            save_paper(conn, paper_entry)

            persist_analysis(
                conn,
                paper_obj,
                review_type,
                paper_id=paper_id,
                thread_id=thread_id,
                model="local",
                app_version="1.0.0",
                duration_ms=duration_ms,
            )

            yield format_sse(
                {
                    "status": "complete",
                    "data": paper_obj.model_dump(mode="json"),
                }
            )

        except asyncio.CancelledError:
            raise
        except ValueError as exc:
            yield format_sse(
                {
                    "status": "error",
                    "code": "INVALID_PDF",
                    "message": str(exc),
                    "action": "Envie um arquivo PDF com camada de texto selecionável (não apenas imagem escaneada).",
                }
            )
        except httpx.ReadTimeout:
            yield format_sse(
                {
                    "status": "error",
                    "code": "OLLAMA_TIMEOUT",
                    "message": "O modelo local demorou demais para responder.",
                    "action": "Verifique se outro modelo pesado está carregado ou tente um artigo menor.",
                }
            )
        except HTTPException as exc:
            detail = (
                exc.detail
                if isinstance(exc.detail, dict)
                else {"message": str(exc.detail)}
            )
            yield format_sse({"status": "error", **detail})
        except Exception as exc:
            msg = str(exc)
            if "11434" in msg or "Connection refused" in msg or "ConnectError" in msg:
                yield format_sse(
                    {
                        "status": "error",
                        "code": "OLLAMA_OFFLINE",
                        "message": "Não foi possível conectar ao Ollama (porta 11434).",
                        "action": "Inicie o Ollama neste computador e tente novamente.",
                    }
                )
            else:
                yield format_sse(
                    {
                        "status": "error",
                        "code": "EXTRACTION_ERROR",
                        "message": msg
                        or "Ocorreu um erro inesperado durante a extração.",
                    }
                )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
