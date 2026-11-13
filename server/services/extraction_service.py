from langchain_core.prompts import ChatPromptTemplate
from pydantic import ValidationError

from core.llm import structured_llm
from schemas.LiteratureReviewType import PROMPTS, ReviewType
from schemas.PaperDetails import PaperAnalysis

SYSTEM_CONSTRAINTS = """
Rules (non-negotiable):
- Only extract what is explicitly present in the text.
- If a field is not found, return an empty value. Do NOT guess.
- 'authors': list of strings, one per author.
- 'datasets_used': list of strings, exact dataset names only (e.g. 'ImageNet').
- 'main_findings': list of 3-5 concrete results, each with numbers if present.
- 'limitations': list of at most 3, only explicitly stated.
- 'referenced_foundational_work': list of at most 5 author or method names.
- 'core_methodology': one paragraph, max 120 words, only the proposed method.
- Never write "the paper discusses", "various aspects", or filler phrases.
"""

async def extract_paper(extracted_text: str, review_type: ReviewType) -> PaperAnalysis:
    system_text = (
        "Act as my research assistant. "
        + PROMPTS[review_type]
        + "\n\n"
        + SYSTEM_CONSTRAINTS
    )
    
    system_text = system_text.replace("{", "{{").replace("}", "}}")

    custom_prompt = ChatPromptTemplate.from_messages([
        ("system", system_text),
        (
            "user",
            "Paper text:\n\n{paper_text}\n\n"
            "Return ONLY a valid JSON object matching the schema. "
            "No prose, no markdown, no explanations.",
        ),
    ])

    chain = custom_prompt | structured_llm

    for attempt in range(2):
        try:
            result = await chain.ainvoke({"paper_text": extracted_text})
            return PaperAnalysis.model_validate(result)
        except ValidationError:
            if attempt == 1:
                raise
            chain = custom_prompt | structured_llm.bind(temperature=0.3)