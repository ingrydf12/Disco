import asyncio
import json

from fastapi import APIRouter, File, Request, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from schemas.LiteratureReviewType import ReviewType
from schemas.PaperDetails import PaperAnalysis
from utils.PDFExtractor import extract_text_from_pdf_bytes
from utils.PDFReader import _read_pdf

from services.extraction_service import extract_paper
from services.paper_store import save_paper
from services.normalize_models import _is_empty, _normalize_paper
from core.repositories.paper_repository import persist_analysis

from database.deps import Conn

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
    review_type: ReviewType = Form(ReviewType.INVESTIGATIVE),
    max_pages: int = Form(8),
):
    filename = file.filename or "unknown_paper.pdf"

    async def event_generator():
        try:
            yield format_sse({"status": "progress", "message": "Receiving PDF..."})

            pdf_bytes = await _read_pdf(file)

            yield format_sse(
                {
                    "status": "progress",
                    "message": f"Parsing PDF (max {max_pages} pages)...",
                }
            )

            if await request.is_disconnected():
                return

            extracted_text = await asyncio.to_thread(
                extract_text_from_pdf_bytes, pdf_bytes, max_pages=max_pages
            )

            if not extracted_text:
                yield format_sse(
                    {
                        "status": "error",
                        "message": "Could not extract readable text from PDF.",
                    }
                )
                return

            yield format_sse(
                {
                    "status": "progress",
                    "message": f"Running local LLM structured extraction "
                    f"({review_type.value} review)...",
                }
            )

            if await request.is_disconnected():
                return

            result = await extract_paper(extracted_text, review_type)
            paper_obj = _normalize_paper(result)
            raw = _as_dict(paper_obj)
            paper = raw

            if _is_empty(paper):
                yield format_sse(
                    {
                        "status": "warning",
                        "message": (
                            "Extração retornou poucos campos preenchidos. "
                            "Verifique a qualidade do PDF ou o modelo local."
                        ),
                    }
                )

            paper_obj = PaperAnalysis(**paper)

            paper_entry = {
                "id": filename,
                "title": paper.get("title") or filename,
                "authors": paper.get("authors") or [],
                "data": paper,
            }

            # DB.ARCH: salvar papel no .db interno do aplicativo
            save_paper(conn, paper_entry)

            run_id = persist_analysis(
                conn,
                paper_obj,
                review_type,
                paper_id=filename,
                model="local",
                app_version="1.0.0",
            )

            yield format_sse(
                {
                    "status": "complete",
                    "data": {
                        "paper": paper,
                        "raw": raw,
                        "review_type": review_type.value,
                        "run_id": run_id,
                    },
                }
            )

        except asyncio.CancelledError:
            raise
        except HTTPException as exc:
            yield format_sse({"status": "error", "message": exc.detail})
        except Exception as exc:
            yield format_sse({"status": "error", "message": str(exc)})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
