
from langchain_core.prompts import ChatPromptTemplate

from core.llm import structured_llm
from schemas.LiteratureReviewType import PROMPTS, ReviewType


async def extract_paper(extracted_text: str, review_type: ReviewType):
    custom_prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            f"Act as my research assistant. {PROMPTS[review_type]}"
        ),
        (
            "user",
            f"Extracted Paper Content with selected literature review type "
            f"{review_type.value}:\n\n{{paper_text}}"
        )
    ])

    dynamic_chain = custom_prompt | structured_llm

    result = await dynamic_chain.ainvoke({
        "paper_text": extracted_text
    })

    return result
