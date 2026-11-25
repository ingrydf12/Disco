import hashlib
import re
from dataclasses import dataclass
import pymupdf

@dataclass(frozen=True)
class ExtractedDocument:
    text: str
    content_hash: str
    total_pages: int
    extracted_pages: list[int]
    metadata_year: int | None = None

def _clean_page_text(raw: str) -> str:
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", raw)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()

def _extract_metadata_year(doc: pymupdf.Document) -> int | None:
    meta = doc.metadata or {}
    for key in ("creationDate", "modDate", "subject", "keywords"):
        val = str(meta.get(key) or "")
        match = re.search(r"(19\d{2}|20\d{2})", val)
        if match:
            year = int(match.group(1))
            if 1950 <= year <= 2030:
                return year
    return None

def _find_references_page(page_texts: list[str]) -> int | None:
    pattern = re.compile(
        r"(?:^|\n)\s*(?:\d+\.?\s*)?(?:references|bibliography|referências|bibliografia)\s*(?:\n|$)",
        flags=re.IGNORECASE,
    )
    for idx in range(len(page_texts) - 1, -1, -1):
        if pattern.search(page_texts[idx]):
            return idx
    return None

def _select_page_indices(
    total_pages: int,
    max_pages: int,
    refs_page: int | None = None,
) -> list[int]:
    if total_pages <= 0 or max_pages <= 0:
        return []
    if total_pages <= max_pages:
        return list(range(total_pages))
    if max_pages == 1:
        return [0]

    tail_budget = max(2, round(max_pages * 0.35))
    head_budget = max(1, max_pages - tail_budget)

    head_indices = list(range(head_budget))

    if refs_page is not None:
        start_tail = max(head_budget, refs_page - 1)
        end_tail = min(total_pages, start_tail + tail_budget)
        tail_indices = list(range(start_tail, end_tail))
    else:
        tail_indices = list(range(total_pages - tail_budget, total_pages))

    return sorted(set(head_indices + tail_indices))

def extract_text_from_pdf_bytes(
    pdf_bytes: bytes,
    max_pages: int = 8,
    max_chars: int = 24_000,
) -> ExtractedDocument:
    content_hash = hashlib.sha256(pdf_bytes).hexdigest()

    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        total_pages = len(doc)
        metadata_year = _extract_metadata_year(doc)
        all_pages_text = [_clean_page_text(page.get_text("text")) for page in doc]

    if not any(all_pages_text):
        raise ValueError(
            "O PDF não possui texto selecionável (pode ser um documento escaneado como imagem)."
        )

    refs_page = _find_references_page(all_pages_text)
    selected_indices = _select_page_indices(total_pages, max_pages, refs_page)

    chunks: list[str] = []
    prev_idx: int | None = None

    for idx in selected_indices:
        if prev_idx is not None and idx > prev_idx + 1:
            omitted = idx - prev_idx - 1
            chunks.append(f"\n--- [{omitted} intermediate page(s) omitted] ---\n")

        page_text = all_pages_text[idx]
        if page_text:
            chunks.append(f"[Page {idx + 1}/{total_pages}]\n{page_text}")
        prev_idx = idx

    combined_text = "\n\n".join(chunks)

    if len(combined_text) > max_chars:
        head_chars = int(max_chars * 0.60)
        tail_chars = max_chars - head_chars
        combined_text = (
            combined_text[:head_chars].rstrip()
            + "\n\n--- [Text truncated to fit context budget] ---\n\n"
            + combined_text[-tail_chars:].lstrip()
        )

    return ExtractedDocument(
        text=combined_text,
        content_hash=content_hash,
        total_pages=total_pages,
        extracted_pages=[i + 1 for i in selected_indices],
        metadata_year=metadata_year,
    )