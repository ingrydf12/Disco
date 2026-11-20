import re
import unicodedata
from typing import Any
from schemas.PaperDetails import PaperAnalysis

def _normalize_str(s: str) -> str:
    s = s.replace("\u02dc", "\u0303")
    s = s.replace("\u02c6", "\u0302")
    s = s.replace("\u00b4", "\u0301")
    return unicodedata.normalize("NFC", s).strip()

def _normalize_year(value: Any) -> int | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if 1000 <= value <= 9999 else None
    match = re.search(r"\b(19\d{2}|20\d{2})\b", str(value))
    return int(match.group(1)) if match else None

def _is_empty(c: dict[str, Any] | PaperAnalysis) -> bool:
    data = c.model_dump() if isinstance(c, PaperAnalysis) else c
    return not any(
        [
            data.get("core_methodology"),
            data.get("datasets_used"),
            data.get("referenced_foundational_work"),
            data.get("main_findings"),
            data.get("concepts_and_keywords"),
        ]
    )

def _normalize_paper(paper: PaperAnalysis | dict[str, Any]) -> PaperAnalysis:
    data = paper.model_dump() if isinstance(paper, PaperAnalysis) else dict(paper)
    for k, v in data.items():
        if k == "year":
            data[k] = _normalize_year(v)
        elif isinstance(v, str):
            data[k] = _normalize_str(v)
        elif isinstance(v, list):
            cleaned_list: list[str] = []
            seen: set[str] = set()
            for item in v:
                if not isinstance(item, str):
                    continue
                norm_item = _normalize_str(item)
                if norm_item and norm_item.lower() not in seen:
                    seen.add(norm_item.lower())
                    cleaned_list.append(norm_item)
            data[k] = cleaned_list

    return PaperAnalysis.model_validate(data)