import json
import logging
import time
from typing import Dict, Tuple

from langchain_core.prompts import ChatPromptTemplate
from pydantic import ValidationError

from core.llm import structured_llm
from schemas.LiteratureReviewType import PROMPTS, ReviewType
from schemas.PaperDetails import PaperAnalysis
from services.normalize_models import _normalize_paper

log = logging.getLogger(__name__)

MAX_INPUT_CHARS = 18000
_ANALYSIS_CACHE: Dict[Tuple[str, ReviewType], PaperAnalysis] = {}
BASE_EXTRACTION_RULES = (
    "\n\nStrict Extraction Rules:\n"
    "1. Rely ONLY on the provided text. Do not infer or extrapolate missing facts.\n"
    "2. If a field has no explicit evidence in the text (e.g., no datasets used), "
    'return an empty list [] or empty string "" (or null for year). NEVER output "N/A" or "None".\n'
    "3. Keep list items concise and canonical (e.g., 'XGBoost', 'Devign', 'Steenhoek et al., 2023') "
    "to enable accurate knowledge graph linking.\n"
    "4. Extract 'year' as a 4-digit integer from publication headers/footers or metadata if present, else null.\n"
    "5. Extract 'concepts_and_keywords' with key technical methods, models, architectures, and domain terms.\n"
    "6. Extract 'referenced_foundational_work' with important cited papers, baselines, or standards mentioned in the text or references.\n"
    "7. Output valid JSON matching ALL keys of the requested schema:\n"
    '   {{"title": str|null, "year": int|null, "authors": [str], "core_methodology": str, '
    '"concepts_and_keywords": [str], "datasets_used": [str], "main_findings": [str], '
    '"limitations": [str], "referenced_foundational_work": [str]}}'
)

def _fit_context_window(text: str, max_chars: int = MAX_INPUT_CHARS) -> str:
    if len(text) <= max_chars:
        return text
    head_chars = int(max_chars * 0.75)
    tail_chars = max_chars - head_chars
    return (
        text[:head_chars].rstrip()
        + "\n\n--- [Middle section trimmed for token budget] ---\n\n"
        + text[-tail_chars:].lstrip()
    )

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
