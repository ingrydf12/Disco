import re
from typing import Any, List, Optional
from pydantic import BaseModel, Field, field_validator
from pydantic.json_schema import SkipJsonSchema
from schemas.GenericalReviewType import ReviewType

class PaperAnalysis(BaseModel):
    paper_id: SkipJsonSchema[Optional[str]] = Field(default=None)
    review_type: SkipJsonSchema[ReviewType] = Field(default=ReviewType.NARRATIVE)
    from_cache: SkipJsonSchema[bool] = Field(default=False)

    title: str = Field(
        ...,
        min_length=2,
        description="REQUIRED: Exact title of the academic paper from page 1, without '.pdf'.",
    )
    year: Optional[int] = Field(
        ...,
        description="4-digit publication year from headers, footers, copyright lines (©), or arXiv ID, else null.",
    )
    authors: List[str] = Field(
        ...,
        min_length=1,
        description="REQUIRED: Full names of ALL paper authors from page 1 in order of appearance (exclude affiliations and emails).",
    )
    core_methodology: str = Field(
        ...,
        min_length=20,
        description=(
            "REQUIRED (2 to 4 concise sentences): HOW the study was conducted — research design, "
            "models/algorithms evaluated, tools, and experimental setup. Do NOT repeat results from main_findings."
        ),
    )
    concepts_and_keywords: List[str] = Field(
        ...,
        min_length=3,
        description="REQUIRED (4 to 8 items): Canonical technical concepts, tasks, or model families (concise noun phrases) for knowledge graph linking.",
    )
    datasets_used: List[str] = Field(
        ...,
        description="Canonical names of specific datasets, benchmarks, corpora, or repositories evaluated in the paper, or [] ONLY if none are used.",
    )
    main_findings: List[str] = Field(
        ...,
        min_length=1,
        description=(
            "REQUIRED (3 to 6 concise bullets): Executive synthesis of WHAT the paper discovered, proved, or proposed — "
            "empirical results, comparative metrics, proposed architectures/taxonomies, and main conclusions."
        ),
    )
    limitations: List[str] = Field(
        default_factory=list,
        description=(
            "2 to 5 concrete limitations, threats to validity, open technical challenges, or scope boundaries "
            "acknowledged by the authors."
        ),
    )
    referenced_foundational_work: List[str] = Field(
        ...,
        min_length=1,
        description=(
            "REQUIRED (4 to 8 items): Key prior studies, baselines, or standards cited in the text and resolved against the References section, "
            "formatted as 'Authors (Year). Full Paper Title. Venue/Journal'. NEVER cite the analyzed paper itself."
        ),
    )

    @field_validator("year", mode="before")
    @classmethod
    def coerce_year(cls, v: Any) -> Optional[int]:
        if v is None or isinstance(v, bool):
            return None
        if isinstance(v, int):
            return v if 1900 <= v <= 2100 else None
        match = re.search(r"\b(19\d{2}|20\d{2})\b", str(v))
        return int(match.group(1)) if match else None

    @field_validator("core_methodology", mode="before")
    @classmethod
    def coerce_methodology_to_str(cls, v: Any) -> str:
        if isinstance(v, list):
            return " ".join(str(item).strip() for item in v if item)
        return str(v or "").strip()

    @field_validator(
        "authors",
        "concepts_and_keywords",
        "datasets_used",
        "main_findings",
        "limitations",
        "referenced_foundational_work",
        mode="before",
    )
    @classmethod
    def clean_empty_placeholders(cls, v: Any) -> List[str]:
        if not v:
            return []
        if isinstance(v, str):
            v = [v]
        invalid = {
            "n/a",
            "none",
            "not mentioned",
            "not specified",
            "não especificado",
            "null",
            "-",
            "unknown",
        }
        seen = set()
        cleaned: List[str] = []
        for item in v:
            text = str(item).strip()
            key = text.lower()
            if not text or key in invalid or key in seen:
                continue
            seen.add(key)
            cleaned.append(text)
        return cleaned