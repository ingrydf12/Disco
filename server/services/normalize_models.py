import unicodedata
from schemas.PaperDetails import PaperAnalysis

def _normalize_str(s: str) -> str:
    s = s.replace("\u02dc", "\u0303")
    s = s.replace("\u02c6", "\u0302")
    s = s.replace("\u00b4", "\u0301")
    return unicodedata.normalize("NFC", s)

def _is_empty(c: PaperAnalysis) -> bool:
    return not any(
        [
            c.get("core_methodology"),
            c.get("datasets_used"),
            c.get("referenced_foundational_work"),
        ]
    )

def _normalize_paper(paper: PaperAnalysis) -> PaperAnalysis:
    data = paper.model_dump()
    for k, v in data.items():
        if isinstance(v, str):
            data[k] = _normalize_str(v)
        elif isinstance(v, list):
            data[k] = [_normalize_str(x) if isinstance(x, str) else x for x in v]
    return PaperAnalysis(**data)
