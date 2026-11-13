from langchain_core.prompts import ChatPromptTemplate
from schemas.GenericalReviewType import ReviewType

async def extract_metadata(text: str) -> dict:
    """First ~1500 tokens: title, authors, abstract."""
    prompt = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                "Extract ONLY the title and authors. "
                "Return a JSON object with 'title' (string) and 'authors' (array of strings). "
                "If not found, return empty values. Do not invent.",
            ),
            ("user", text[:3000]),
        ]
    )
    return await (prompt | structured_llm_metadata).ainvoke({})


async def extract_methodology(text: str, review_type: ReviewType):
    """methodology, datasets."""
    prompt = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                f"You are extracting METHODOLOGY and DATASETS for a {review_type.value} review. "
                "Return JSON: {'core_methodology': str, 'datasets_used': [str]}. "
                "core_methodology: one paragraph, max 120 words, only what the paper actually proposes. "
                "datasets_used: exact dataset names only (e.g. 'ImageNet', 'WMT 2014'). "
                "If a dataset name is ambiguous, omit it. Do not include general concepts.",
            ),
            ("user", text[2000:6000]),
        ]
    )
    return await (prompt | structured_llm_method).ainvoke({})


async def extract_results(text: str):
    """findings, limitations, references."""
    prompt = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                "Extract RESULTS and LIMITATIONS. Return JSON: "
                "{'main_findings': [str], 'limitations': [str], "
                "'referenced_foundational_work': [str]}. "
                "main_findings: 3-5 bullet points, each a concrete result with a number if present. "
                "limitations: only explicitly stated limitations, max 3. "
                "referenced_foundational_work: author names or method names the paper builds on, max 5. "
                "No generic filler. No 'the paper discusses'.",
            ),
            ("user", text[-4000:]),
        ]
    )
    return await (prompt | structured_llm_results).ainvoke({})
