import hashlib
from dataclasses import dataclass

import pymupdf

from utils.pre_processing import (
    _clean_page_text,
    _extract_metadata_year,
    _find_references_page,
)

MAX_PDF_BYTES = 50 * 1024 * 1024
MIN_TOTAL_CHARS = 200
_TRUNC_MARKER = "\n\n--- [Text truncated to fit context budget] ---\n\n"

@dataclass(frozen=True)
class ExtractedDocument:
    text: str
    content_hash: str
    total_pages: int
    extracted_pages: list[int]
    metadata_year: int | None = None


def _select_page_indices(
    total_pages: int, max_pages: int, refs_page: int | None = None
) -> list[int]:
    if total_pages <= 0 or max_pages <= 0:
        return []
    if total_pages <= max_pages:
        return list(range(total_pages))
    if max_pages == 1:
        return [0]

    tail_budget = min(max(2, round(max_pages * 0.35)), max_pages - 1)
    head_budget = max_pages - tail_budget
    head = list(range(head_budget))

    if refs_page is not None:
        start = max(head_budget, refs_page - 1)
        start = min(start, total_pages - tail_budget)
        tail = list(range(start, start + tail_budget))
    else:
        tail = list(range(total_pages - tail_budget, total_pages))

    return sorted(set(head + tail))


def _truncate(text: str, max_chars: int) -> str:
    if len(text) <= max_chars:
        return text
    budget = max_chars - len(_TRUNC_MARKER)
    head_n = int(budget * 0.60)
    tail_n = budget - head_n
    head, tail = text[:head_n], text[-tail_n:]

    cut = head.rfind("\n")
    if cut > head_n * 0.7:
        head = head[:cut]
    cut = tail.find("\n")
    if 0 <= cut < tail_n * 0.3:
        tail = tail[cut + 1 :]

    return head.rstrip() + _TRUNC_MARKER + tail.lstrip()


def extract_text_from_pdf_bytes(
    pdf_bytes: bytes,
    max_pages: int = 8,
    max_chars: int = 24_000,
) -> ExtractedDocument:
    if not pdf_bytes:
        raise ValueError("Arquivo vazio.")
    if len(pdf_bytes) > MAX_PDF_BYTES:
        raise ValueError("PDF acima do tamanho máximo permitido.")

    content_hash = hashlib.sha256(pdf_bytes).hexdigest()

    try:
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError("PDF inválido ou corrompido.") from exc

    with doc:
        if doc.needs_pass:
            raise ValueError("O PDF está protegido por senha.")

        total_pages = len(doc)
        metadata_year = _extract_metadata_year(doc)

        cache: dict[int, str] = {}

        def get_text(i: int) -> str:
            if i not in cache:
                cache[i] = _clean_page_text(doc[i].get_text("text"))
            return cache[i]

        refs_page = _find_references_page(total_pages, get_text)
        selected = _select_page_indices(total_pages, max_pages, refs_page)

        chunks: list[str] = []
        used_pages: list[int] = []
        prev_idx: int | None = None

        for idx in selected:
            if prev_idx is not None and idx > prev_idx + 1:
                omitted = idx - prev_idx - 1
                chunks.append(f"\n--- [{omitted} intermediate page(s) omitted] ---\n")
            text = get_text(idx)
            if text:
                chunks.append(f"[Page {idx + 1}/{total_pages}]\n{text}")
                used_pages.append(idx + 1)
            prev_idx = idx

    combined = "\n\n".join(chunks)

    if sum(len(get_text_len) for get_text_len in chunks) < MIN_TOTAL_CHARS:
        raise ValueError("O PDF não possui texto selecionável suficiente ")

    return ExtractedDocument(
        text=_truncate(combined, max_chars),
        content_hash=content_hash,
        total_pages=total_pages,
        extracted_pages=used_pages,
        metadata_year=metadata_year,
    )