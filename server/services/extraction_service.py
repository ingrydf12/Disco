import json
import logging
import re
import time
from typing import Dict, Tuple

from langchain_core.prompts import ChatPromptTemplate
from pydantic import ValidationError

from core.llm import get_structured_llm
from schemas.LiteratureReviewType import PROMPTS, ReviewType
from schemas.PaperDetails import PaperAnalysis
from services.normalize_models import _normalize_paper

log = logging.getLogger(__name__)

# start: GEMINI review: (bug: estava cortando as referencias)
MAX_INPUT_CHARS = 22000
MAX_REFERENCES_CHARS = 7500
_ANALYSIS_CACHE: Dict[Tuple[str, ReviewType], PaperAnalysis] = {}
BASE_EXTRACTION_RULES = (
    "\n\nStrict Extraction Rules:\n"
    "1. Rely ONLY on the provided text. Do not infer or extrapolate missing facts.\n"
    "2. If a field has no explicit evidence in the text (e.g., no datasets used), "
    'return an empty list [] or empty string "" (or null for year). NEVER output "N/A" or "None".\n'
    "3. Keep 'concepts_and_keywords' and 'datasets_used' concise and canonical (e.g., 'XGBoost', 'Devign') "
    "to enable accurate knowledge graph linking.\n"
    "4. Extract 'year' as a 4-digit integer from publication headers/footers or metadata if present, else null.\n"
    "5. Extract 'concepts_and_keywords' with key technical methods, models, architectures, and domain terms.\n"
    "6. For 'referenced_foundational_work': identify the key cited papers, baselines, and standards that the study "
    "builds upon or compares against, and ALWAYS resolve in-text citations (such as '[12]' or 'Zhang et al., 2022') "
    "using the full bibliographic entry from the References/Bibliography section at the end of the text.\n"
    "   - Format each entry with complete metadata when available: "
    "'Authors (Year). Full Paper Title. Venue/Journal' "
    "(e.g., 'Steenhoek, B., Rahman, M. M., Jiles, R., & Le, W. (2023). An Empirical Study of Deep Learning Models for Vulnerability Detection. ICSE').\n"
    "   - NEVER output bare 'Author et al.' without the paper title and year unless the full entry is completely absent from the text.\n"
    "7. Output valid JSON matching ALL keys of the requested schema:\n"
    '   {{"title": str|null, "year": int|null, "authors": [str], "core_methodology": str, '
    '"concepts_and_keywords": [str], "datasets_used": [str], "main_findings": [str], '
    '"limitations": [str], "referenced_foundational_work": [str]}}'
)

_REFERENCES_HEADER_RE = re.compile(
    r"(?im)^\s*(?:\d+(?:\.\d+)*\.?\s*)?(?:references|bibliography|refer[êe]ncias(?:\s+bibliogr[áa]ficas)?)\s*$"
)

def _extract_references_block(text: str) -> tuple[str, str]:
    """Separa o corpo do artigo da seção de Referências para evitar que seja cortada no meio."""
    matches = list(_REFERENCES_HEADER_RE.finditer(text))
    if not matches:
        return text, ""

    last_match = matches[-1]
    body = text[: last_match.start()].rstrip()
    refs = text[last_match.start() :].strip()
    return body, refs

def _fit_context_window(text: str, max_chars: int = MAX_INPUT_CHARS) -> str:
    if len(text) <= max_chars:
        return text

    body, refs = _extract_references_block(text)

    if refs:
        refs_budget = min(len(refs), MAX_REFERENCES_CHARS)
        body_budget = max_chars - refs_budget - 120
        trimmed_refs = refs[:refs_budget].rstrip()

        if len(body) <= body_budget:
            trimmed_body = body
        else:
            head_chars = int(body_budget * 0.8)
            tail_chars = body_budget - head_chars
            trimmed_body = (
                body[:head_chars].rstrip()
                + "\n\n--- [Middle body trimmed for token budget] ---\n\n"
                + body[-tail_chars:].lstrip()
            )

        return f"{trimmed_body}\n\n{trimmed_refs}"

    head_chars = int(max_chars * 0.75)
    tail_chars = max_chars - head_chars
    return (
        text[:head_chars].rstrip()
        + "\n\n--- [Middle section trimmed for token budget] ---\n\n"
        + text[-tail_chars:].lstrip()
    )
# end: GEMINI review: (bug: estava cortando as referencias)
# in new version: validar o código novamente e melhorar o pre-processing

async def extract_paper(
    extracted_text: str,
    review_type: ReviewType,
    content_hash: str | None = None,
    use_cache: bool = True,
) -> tuple[PaperAnalysis, int]:
    if use_cache and content_hash and (content_hash, review_type) in _ANALYSIS_CACHE:
        log.info(
            "Memory cache hit for paper %s [%s]", content_hash[:12], review_type.value
        )
        cached = _ANALYSIS_CACHE[(content_hash, review_type)].model_copy(
            update={"from_cache": True}
        )
        return cached, 0

    text = _fit_context_window(extracted_text, MAX_INPUT_CHARS)

    system_text = (
        "Act as an academic research assistant. "
        + PROMPTS[review_type]
        + BASE_EXTRACTION_RULES
    )

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", system_text),
            (
                "user",
                "Paper text:\n\n{paper_text}\n\n"
                "Return ONLY a valid JSON object matching all schema keys. "
                "No prose, no markdown, no explanations.",
            ),
        ]
    )

    structured_llm = await get_structured_llm()
    chain = prompt | structured_llm
    started_at = time.perf_counter()
    raw_result = None
    last_error = None

    for attempt in range(2):
        try:
            if attempt == 0:
                raw_result = await chain.ainvoke({"paper_text": text})
            else:
                repair_prompt = ChatPromptTemplate.from_messages(
                    [
                        (
                            "system",
                            "You are a strict JSON schema repair assistant. "
                            "Fix the JSON object so it satisfies the validation errors. "
                            "Return ONLY valid JSON.",
                        ),
                        (
                            "user",
                            "Broken JSON:\n{broken_json}\n\n"
                            "Validation errors:\n{errors}\n\n"
                            "Return ONLY the corrected JSON.",
                        ),
                    ]
                )
                repair_chain = repair_prompt | structured_llm
                raw_result = await repair_chain.ainvoke(
                    {
                        "broken_json": json.dumps(raw_result, default=str),
                        "errors": str(last_error),
                    }
                )

            paper = PaperAnalysis.model_validate(raw_result)
            normalized = _normalize_paper(paper)

            elapsed_ms = int((time.perf_counter() - started_at) * 1000)
            log.info(
                "Extracted paper [%s] in %d ms (attempt %d)",
                review_type.value,
                elapsed_ms,
                attempt + 1,
            )

            if content_hash:
                _ANALYSIS_CACHE[(content_hash, review_type)] = normalized

            return normalized, elapsed_ms

        except ValidationError as exc:
            last_error = exc.errors()
            log.warning(
                "Extraction attempt %d failed validation: %s",
                attempt + 1,
                last_error,
            )
            if attempt == 1:
                raise