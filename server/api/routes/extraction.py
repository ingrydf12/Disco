import asyncio
from typing import Optional
from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import StreamingResponse

from core.repositories.chat_history_repository import link_paper
from core.repositories.paper_repository import (
    get_cached_analysis,
)
from database.deps import Conn
from schemas.LiteratureReviewType import ReviewType
from api.routes.ollama_verify import get_active_model
from database.paper.persistence import _build_validated_paper, _save_extraction_records
from services.extraction_service import extract_paper

from utils.PDFExtractor import extract_text_from_pdf_bytes
from utils.PDFReader import _read_pdf
from utils.stream.stream_events import format_sse
from utils.stream.exceptions import _format_exception_sse

OLLAMA_SEMAPHORE = asyncio.Semaphore(1)
router = APIRouter()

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
    filename = file.filename or "unknown_paper.pdf"

    async def event_generator():
        try:
            yield format_sse({"status": "progress", "message": "Recebendo PDF..."})
            pdf_bytes = await _read_pdf(file)

            if await request.is_disconnected():
                return

            yield format_sse(
                {
                    "status": "progress",
                    "message": f"Extraindo texto do PDF (até {max_pages} páginas)...",
                }
            )

            extracted_doc = await asyncio.to_thread(
                extract_text_from_pdf_bytes, pdf_bytes, max_pages=max_pages
            )

            del pdf_bytes

            if not extracted_doc.text.strip():
                yield format_sse(
                    {
                        "status": "error",
                        "code": "EMPTY_PDF_TEXT",
                        "message": "Não foi possível extrair texto legível do PDF.",
                    }
                )
                return

            paper_id = extracted_doc.content_hash
            selected_model = await get_active_model(model)

            # cache-hit
            if not force_refresh:
                cached_paper = get_cached_analysis(conn, paper_id, review_type, model=selected_model)
                if cached_paper is not None:
                    yield format_sse(
                        {
                            "status": "progress",
                            "from_cache": True,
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

            # security - 1 arquivo por vez no ollama
            if OLLAMA_SEMAPHORE.locked():
                yield format_sse(
                    {
                        "status": "progress",
                        "message": "Aguardando análise anterior finalizar no modelo local...",
                    }
                )

            async with OLLAMA_SEMAPHORE:
                if await request.is_disconnected():
                    return

                yield format_sse(
                    {
                        "status": "progress",
                        "message": (
                            f"Executando extração estruturada usando {selected_model} "
                            f"- Tipo de revisão: [{review_type.value}]"
                        ),
                    }
                )

                result, duration_ms = await extract_paper(
                    extracted_text=extracted_doc.text,
                    review_type=review_type,
                    model_name=selected_model,
                    content_hash=paper_id,
                    use_cache=not force_refresh,
                )

            if await request.is_disconnected():
                return

            paper_obj, paper_dict, is_sparse = _build_validated_paper(
                result,
                paper_id=paper_id,
                review_type=review_type,
                fallback_title=filename,
                metadata_year=extracted_doc.metadata_year,
            )

            if is_sparse:
                yield format_sse(
                    {
                        "status": "progress",
                        "message": (
                            "Aviso: poucos campos extraídos. "
                            "Verifique a qualidade do PDF ou o modelo local."
                        ),
                    }
                )

            _save_extraction_records(
                conn,
                paper_obj=paper_obj,
                paper_dict=paper_dict,
                extracted_doc=extracted_doc,
                filename=filename,
                review_type=review_type,
                thread_id=thread_id,
                selected_model=selected_model,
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
        except Exception as exc:
            yield _format_exception_sse(exc)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )