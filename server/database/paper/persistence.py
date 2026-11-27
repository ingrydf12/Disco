from typing import Optional
from core.repositories.paper_repository import persist_analysis
from database.deps import Conn
from schemas.GenericalReviewType import ReviewType
from schemas.PaperDetails import PaperAnalysis
from services.extraction_service import PROMPT_VERSION
from services.normalize_models import _is_empty, _normalize_paper
from services.paper_store import save_paper
from utils.PDFExtractor import ExtractedDocument
from utils.stream.stream_events import _as_dict

def _build_validated_paper(
    raw_result,
    *,
    paper_id: str,
    review_type: ReviewType,
    fallback_title: str,
    metadata_year: Optional[int],
) -> tuple[PaperAnalysis, dict, bool]:
    paper_obj = _normalize_paper(raw_result)
    paper_dict = _as_dict(paper_obj)

    paper_dict["paper_id"] = paper_id
    paper_dict["review_type"] = review_type.value

    if not paper_dict.get("title"):
        paper_dict["title"] = fallback_title
    if not paper_dict.get("year") and metadata_year:
        paper_dict["year"] = metadata_year

    is_sparse = _is_empty(paper_dict)
    validated = PaperAnalysis.model_validate(paper_dict)
    return validated, paper_dict, is_sparse

def _save_extraction_records(
    conn: Conn,
    *,
    paper_obj: PaperAnalysis,
    paper_dict: dict,
    extracted_doc: ExtractedDocument,
    filename: str,
    review_type: ReviewType,
    thread_id: Optional[int],
    selected_model: str,
    duration_ms: int,
) -> None:
    paper_id = extracted_doc.content_hash

    save_paper(
        conn,
        {
            "id": paper_id,
            "title": paper_obj.title or filename,
            "authors": paper_obj.authors,
            "year": paper_obj.year,
            "source_filename": filename,
            "extracted_text": extracted_doc.text,
            "page_count": extracted_doc.total_pages,
            "data": paper_dict,
        },
    )

    persist_analysis(
        conn,
        paper_obj,
        review_type,
        paper_id=paper_id,
        thread_id=thread_id,
        model=selected_model,
        prompt_version=PROMPT_VERSION,
        app_version="1.0.0",
        duration_ms=duration_ms,
    )