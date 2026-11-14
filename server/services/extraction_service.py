import logging

from langchain_core.prompts import ChatPromptTemplate
from pydantic import ValidationError

from core.llm import structured_llm
from schemas.LiteratureReviewType import PROMPTS, ReviewType
from schemas.PaperDetails import PaperAnalysis
from services.normalize_models import _normalize_paper

log = logging.getLogger(__name__)

MAX_INPUT_CHARS = 20000

SYSTEM_CONSTRAINTS = """
Rules (non-negotiable — these override any conflicting instruction above):
- Return ALL 7 fields below. If a field is not found, use "" or [].
  Never omit a field from the JSON.
- 'title': string.
- 'authors': list of strings.
- 'core_methodology': one paragraph, max 120 words.
- 'datasets_used': list of exact dataset names.
- 'main_findings': list of 3-5 concrete results with numbers.
- 'limitations': list of at most 3, explicitly stated.
- 'referenced_foundational_work': list of at most 5 names.
- Never write filler like "the paper discusses".
"""

async def extract_paper(extracted_text: str, review_type: ReviewType) -> PaperAnalysis:
    text = extracted_text[:MAX_INPUT_CHARS]

    system_text = (
        "Act as my research assistant. "
        + PROMPTS[review_type]
        + "\n\n"
        + SYSTEM_CONSTRAINTS
    )

    custom_prompt = ChatPromptTemplate.from_messages(
        [
            ("system", system_text),
            (
                "user",
                "Paper text:\n\n{paper_text}\n\n"
                "Return ONLY a valid JSON object matching the schema. "
                "No prose, no markdown, no explanations.",
            ),
        ]
    )

    chain = custom_prompt | structured_llm

    for attempt in range(2):
        try:
            result = await chain.ainvoke({"paper_text": text})
            paper = PaperAnalysis.model_validate(result)
            return _normalize_paper(paper)
        except ValidationError as exc:
            log.warning(
                "extraction attempt %d failed: %s",
                attempt + 1,
                exc.errors(),
            )
            if attempt == 1:
                raise

            retry_prompt = ChatPromptTemplate.from_messages(
                [
                    (
                        "system",
                        system_text + "\nPrevious attempt failed validation. "
                        "Ensure ALL 7 fields are present and types match.",
                    ),
                    ("user", "Paper text:\n\n{paper_text}\n\nReturn ONLY valid JSON."),
                ]
            )
            chain = retry_prompt | structured_llm
