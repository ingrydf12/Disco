from typing import Any, List, Optional

from fastapi import logger

from schemas.GenericalReviewType import ReviewType
from schemas.LiteratureReviewType import SCHEMAS
from schemas.PaperDetails import PaperAnalysis

PLACEHOLDERS = {
    "not reported", "n/a", "na", "none", "", "unknown", "null",
    "not specified", "not available", "não reportado",
}

def _to_str(v: Any) -> Optional[str]:
    if v is None:
        return None
    if isinstance(v, str):
        s = v.strip()
    elif isinstance(v, dict):
        s = (v.get("title") or v.get("name") or v.get("text") or "").strip()
    elif isinstance(v, (list, tuple)):
        return _to_str(v[0]) if v else None
    else:
        s = str(v).strip()
    return None if (not s or s.lower() in PLACEHOLDERS) else s


def _to_list(v: Any) -> List[str]:
    if v is None:
        return []
    if isinstance(v, str):
        v = [v]
    elif not isinstance(v, (list, tuple)):
        v = [v]
    out, seen = [], set()
    for item in v:
        s = _to_str(item)
        if s and s.lower() not in seen:
            seen.add(s.lower())
            out.append(s)
    return out


_COERCERS = {"str": _to_str, "list": _to_list}

def _pick(raw: dict, candidates: List[str]) -> Any:
    """Retorna o primeiro valor não-vazio entre as chaves candidatas."""
    for key in candidates:
        if key in raw and raw[key] not in (None, "", [], {}):
            return raw[key]
    return None


def normalize(raw: dict, review_type: ReviewType) -> PaperAnalysis:
    raw = raw or {}
    schema = SCHEMAS.get(review_type, SCHEMAS[ReviewType.NARRATIVE])

    canonical: PaperAnalysis = {}
    for field_name, spec in schema.fields.items():
        value = _pick(raw, spec.candidates)
        canonical[field_name] = _COERCERS[spec.kind](value)

    canonical["raw"] = raw
    canonical["review_type"] = review_type.value

    if _is_empty(canonical):
        logger.warning(
            "Extração vazia (tipo=%s). Chaves no raw=%s",
            review_type.value, list(raw.keys()),
        )

    return canonical


def _is_empty(c: PaperAnalysis) -> bool:
    return not any([
        c.get("core_methodology"),
        c.get("datasets_used"),
        c.get("referenced_foundational_work"),
    ])