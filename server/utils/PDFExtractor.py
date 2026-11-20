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


def _clean_page_text(raw: str) -> str:
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", raw)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()

# GEMINI generated: funcao criada para pegar maior parte do inicio e a parte final do papel
def _select_page_indices(total_pages: int, max_pages: int) -> list[int]:
    if total_pages <= 0 or max_pages <= 0:
        return []

    if total_pages <= max_pages:
        return list(range(total_pages))

    if max_pages == 1:
        return [0]

    tail_count = max(1, round(max_pages * 0.25))
    head_count = max_pages - tail_count

    head_indices = list(range(head_count))
    tail_indices = list(range(total_pages - tail_count, total_pages))

    return sorted(set(head_indices + tail_indices))

def extract_text_from_pdf_bytes(
    pdf_bytes: bytes,
    max_pages: int = 8,
    max_chars: int = 24_000,
) -> ExtractedDocument:
    content_hash = hashlib.sha256(pdf_bytes).hexdigest()

    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        total_pages = len(doc)
        selected_indices = _select_page_indices(total_pages, max_pages)

        chunks: list[str] = []
        prev_idx: int | None = None

        for idx in selected_indices:
            if prev_idx is not None and idx > prev_idx + 1:
                omitted = idx - prev_idx - 1
                chunks.append(f"\n--- [{omitted} intermediate page(s) omitted] ---\n")

            page_text = _clean_page_text(doc[idx].get_text("text"))
            if page_text:
                chunks.append(f"[Page {idx + 1}/{total_pages}]\n{page_text}")

            prev_idx = idx

    combined_text = "\n\n".join(chunks)

    if len(combined_text) > max_chars:
        head_chars = int(max_chars * 0.75)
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
    )
