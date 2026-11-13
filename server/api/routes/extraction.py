
import asyncio
import json

from fastapi import APIRouter, File, Request, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from schemas.LiteratureReviewType import ReviewType
from utils.PDFExtractor import extract_text_from_pdf_bytes
from utils.PDFReader import _read_pdf

from services.extraction_service import extract_paper
from services.paper_store import save_paper

from services.normalize_models import _is_empty, normalize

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
    return f"data: {json.dumps(data)}\n\n"

@router.post("/extract")
async def extract_paper_stream(
    request: Request,
    file: UploadFile = File(...),
    review_type: ReviewType = Form(ReviewType.INVESTIGATIVE),
):
    pdf_bytes = await _read_pdf(file)
    filename = file.filename or "unknown_paper.pdf"

    async def event_generator():
        try:
            yield format_sse({
                "status": "progress",
                "message": f"Parsing PDF for {review_type.value} review...",
            })
            await asyncio.sleep(0.1)

            if await request.is_disconnected():
                return

            extracted_text = await asyncio.to_thread(
                extract_text_from_pdf_bytes, pdf_bytes, max_pages=20
            )
            
            if not extracted_text:
                yield format_sse({
                    "status": "error",
                    "message": "Could not extract readable text from PDF.",
                })
                return

            yield format_sse({
                "status": "progress",
                "message": "Running local LLM structured extraction...",
            })

            if await request.is_disconnected():
                return

            result = await extract_paper(extracted_text, review_type)
            raw = _as_dict(result)
            paper = normalize(raw, review_type)

            if _is_empty(paper):
                yield format_sse({
                    "status": "warning",
                    "message": (
                        "Extração retornou poucos campos preenchidos. "
                        "Verifique a qualidade do PDF ou o modelo local."
                    ),
                })

            paper_entry = {
                "id": filename,
                "author": ", ".join(paper.get("authors") or []) or "Unknown",
                "data": paper,
            }
            save_paper(paper_entry)

            yield format_sse({
                "status": "complete",
                "data": {
                    "paper": paper,
                    "raw": raw,
                    "review_type": review_type.value,
                },
            })

        except asyncio.CancelledError:
            raise
        except HTTPException as exc:
            yield format_sse({"status": "error", "message": exc.detail})
        except Exception as exc:
            yield format_sse({"status": "error", "message": str(exc)})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
