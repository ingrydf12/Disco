import asyncio
from collections import OrderedDict
import logging
import time
from typing import Tuple

from langchain_core.prompts import ChatPromptTemplate
from pydantic import ValidationError

from api.routes.ollama_verify import DEFAULT_MODEL
from core.llm import get_structured_llm
from schemas.LiteratureReviewType import PROMPTS, ReviewType
from schemas.PaperDetails import PaperAnalysis
from services.normalize_models import _is_empty, _normalize_paper
from utils.pre_processing import _trim_at_line_boundary

# TODO: mover e reanalisar tudo isso para outra parte da aplicacao em outra versão
log = logging.getLogger(__name__)

PROMPT_VERSION = "v1"
LLM_TIMEOUT_S = 90
MAX_INPUT_CHARS = 22_000
MAX_REFERENCES_CHARS = 7_500
MAX_MEMORY_CACHE_ITEMS = 64
_ANALYSIS_CACHE: OrderedDict[Tuple[str, ReviewType, str], PaperAnalysis] = OrderedDict()
BASE_EXTRACTION_RULES = (
    "\n\nStrict Extraction Rules:\n"
    "1. Rely ONLY on the provided text. Never infer, fabricate, or extrapolate missing facts.\n"
    "2. Every required JSON key ('title', 'authors', 'year', 'core_methodology', 'concepts_and_keywords', "
    "'datasets_used', 'main_findings', 'limitations', 'referenced_foundational_work') MUST be populated from the text.\n"
    "3. Keep 'core_methodology' (HOW it was done) strictly distinct from 'main_findings' (WHAT was discovered).\n"
    '4. Use null ONLY for \'year\' when absent, and [] ONLY for absent list fields (like \'datasets_used\') — never "N/A", "None", or "Unknown".'
)

_SYSTEM_PROMPTS: dict[ReviewType, str] = {
    rt: f"Act as an academic research assistant. {prompt_body}{BASE_EXTRACTION_RULES}"
    for rt, prompt_body in PROMPTS.items()
}

_EXTRACTION_PROMPT = ChatPromptTemplate.from_messages(
    [
        ("system", "{system_instructions}"),
        (
            "user",
            "Paper text:\n\n{paper_text}\n\n"
            "Return ONLY a valid JSON object matching all schema keys. "
            "No prose, no markdown, no explanations.",
        ),
    ]
)

# mover funcoes para outra estrutura dentro do projeto
CacheKey = tuple[str, ReviewType, str, str]

def _get_from_memory_cache(key: CacheKey) -> PaperAnalysis | None:
    cached = _ANALYSIS_CACHE.get(key)
    if cached is None:
        return None
    _ANALYSIS_CACHE.move_to_end(key)
    return cached.model_copy(deep=True, update={"from_cache": True})


def _put_in_memory_cache(key: CacheKey, value: PaperAnalysis) -> None:
    _ANALYSIS_CACHE[key] = value.model_copy(deep=True, update={"from_cache": False})
    _ANALYSIS_CACHE.move_to_end(key)
    while len(_ANALYSIS_CACHE) > MAX_MEMORY_CACHE_ITEMS:
        _ANALYSIS_CACHE.popitem(last=False)

class ExtractionError(Exception):
    pass

async def extract_paper(
    extracted_text: str,
    review_type: ReviewType,
    model_name: str = DEFAULT_MODEL,
    content_hash: str | None = None,
    use_cache: bool = True,
) -> tuple[PaperAnalysis, int]:
    active_model = (model_name or "").strip() or DEFAULT_MODEL
    cache_key = (content_hash or "", review_type, active_model, PROMPT_VERSION)

    if use_cache and content_hash:
        cached = _get_from_memory_cache(cache_key)
        if cached is not None:
            return cached.model_copy(deep=True), 0

    fitted_text = _trim_at_line_boundary(extracted_text, MAX_INPUT_CHARS)

    resolved_model, llm = await get_structured_llm(model_name=active_model, num_ctx=8192)
    chain = _EXTRACTION_PROMPT | llm

    started_at = time.perf_counter()
    last_error = None

    for attempt in range(2):
        try:
            response = await asyncio.wait_for(
                chain.ainvoke(
                    {
                        "system_instructions": _SYSTEM_PROMPTS[review_type],
                        "paper_text": fitted_text,
                    }
                ),
                timeout=LLM_TIMEOUT_S,
            )

            if response.get("parsing_error") is not None:
                raise response["parsing_error"]

            parsed = response.get("parsed")
            if parsed is None:
                raise ValueError("Retorno estruturado vazio do LLM.")

            paper = _normalize_paper(
                parsed if isinstance(parsed, PaperAnalysis) else PaperAnalysis.model_validate(parsed)
            )

            if _is_empty(paper):
                last_error = "resultado vazio"
                continue

            elapsed_ms = int((time.perf_counter() - started_at) * 1000)
            log.info(
                "Extracted [%s | %s] %d ms (attempt %d)",
                review_type.value,
                resolved_model,
                elapsed_ms,
                attempt + 1,
            )

            if content_hash:
                _put_in_memory_cache(cache_key, paper.model_copy(deep=True))
            return paper, elapsed_ms

        except (ValidationError, asyncio.TimeoutError, ValueError) as exc:
            last_error = exc
            log.warning("Attempt %d failed: %s", attempt + 1, type(exc).__name__)

    if isinstance(last_error, ValidationError):
        log.warning("ValidationError no PaperAnalysis: %s", last_error.errors())
        raise ExtractionError(
            f"Falha na validação da extração: {last_error.errors()[0]['loc']} -> {last_error.errors()[0]['msg']}"
        ) from last_error

    raise ExtractionError(
        "Não foi possível extrair uma análise válida do paper."
    ) from (last_error if isinstance(last_error, Exception) else None)