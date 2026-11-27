from datetime import date
import re

import pymupdf

_HYPHEN_RE = re.compile(r"([a-zà-öø-ÿ])-[ \t]*\n[ \t]*([a-zà-öø-ÿ])")
_TRAILING_WS_RE = re.compile(r"[ \t]+\n")
_MULTI_NL_RE = re.compile(r"\n{3,}")
_PDF_DATE_RE = re.compile(r"D:(\d{4})")
_YEAR_RE = re.compile(r"(?<!\d)(19[5-9]\d|20\d{2})(?!\d)")
_REFERENCES_HEADER_RE = re.compile(
    r"(?im)^[ \t]*(?:\d+(?:\.\d+)*\.?[ \t]*|[ivxlc]+\.[ \t]*)?"
    r"(?:references?|bibliography|works[ \t]+cited|literature[ \t]+cited|"
    r"refer[êe]ncias?(?:[ \t]+bibliogr[áa]ficas)?|bibliografia|literatura[ \t]+citada)"
    r"[ \t]*:?[ \t]*$"
)
MAX_REFS_SCAN_PAGES = 80

def _clean_page_text(raw: str) -> str:
    text = raw.replace("\u00ad\n", "").replace("\u00ad", "")
    text = _HYPHEN_RE.sub(r"\1\2", text)
    text = _TRAILING_WS_RE.sub("\n", text)
    text = _MULTI_NL_RE.sub("\n\n", text)
    return text.strip()


def _extract_metadata_year(doc: pymupdf.Document) -> int | None:
    meta = doc.metadata or {}
    max_year = date.today().year + 1

    for key in ("subject", "keywords"):
        for m in _YEAR_RE.finditer(str(meta.get(key) or "")):
            year = int(m.group(1))
            if 1950 <= year <= max_year:
                return year

    for key in ("creationDate", "modDate"):
        m = _PDF_DATE_RE.match(str(meta.get(key) or ""))
        if m and 1950 <= int(m.group(1)) <= max_year:
            return int(m.group(1))
    return None


def _find_references_page(total_pages: int, get_text) -> int | None:
    lowest = max(0, total_pages - MAX_REFS_SCAN_PAGES)
    for idx in range(total_pages - 1, lowest - 1, -1):
        if _REFERENCES_HEADER_RE.search(get_text(idx)):
            return idx
    return None

def _trim_at_line_boundary(text: str, max_len: int) -> str:
    if len(text) <= max_len:
        return text
    sliced = text[:max_len]
    floor = int(max_len * 0.7)
    for sep in ("\n\n", "\n"):
        idx = sliced.rfind(sep)
        if idx > floor:
            return sliced[:idx].rstrip()
    return sliced.rstrip()