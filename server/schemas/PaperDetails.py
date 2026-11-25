import re
from typing import Any, List, Optional
from pydantic import BaseModel, Field, field_validator
from schemas.GenericalReviewType import ReviewType

class PaperAnalysis(BaseModel):
    paper_id: Optional[str] = Field(
        default=None,
        description="Internal identifier of the paper (leave null if not provided).",
    )
    review_type: ReviewType = Field(
        default=ReviewType.NARRATIVE,
        description="Literature review lens applied: narrative, investigative, or systematic.",
    )
    title: Optional[str] = Field(
        default=None,
        description="Exact title of the academic paper as printed on the first page.",
    )
    year: Optional[int] = Field(
        default=None,
        description="4-digit publication year (e.g., 2020). Check headers, footers, copyright lines (©), or conference dates. Return null only if completely absent.",
    )
    authors: List[str] = Field(
        default_factory=list,
        description="Full names of the paper authors in order of appearance.",
    )
    core_methodology: str = Field(
        default="",
        description="HOW the study was conducted: research design, algorithms, tools, experimental setup, and validation procedure. Do NOT copy final results here.",
    )
    concepts_and_keywords: List[str] = Field(
        default_factory=list,
        description="5 to 8 core technical concepts, methods, or domain keywords (concise noun phrases).",
    )
    datasets_used: List[str] = Field(
        default_factory=list,
        description="Specific datasets, benchmarks, corpora, or named software repositories evaluated (e.g., 'Qualitas Corpus', 'Apache Tomcat'). Avoid generic labels like 'GitHub repository' if project names exist.",
    )
    main_findings: List[str] = Field(
            ...,
            min_length=1,
            description=(
                "REQUIRED (3 to 6 bullet points): Executive synthesis of WHAT the paper discovered, proved, or proposed. "
                "Include concrete results, performance/energy gains, proposed architectures/taxonomies, and main conclusions from the Abstract, Results, and Conclusion. "
                "Never return an empty list."
            ),
        )

    limitations: List[str] = Field(
        default_factory=list,
        description=(
            "2 to 5 concrete limitations, threats to validity, open security/scalability challenges, or scope boundaries explicitly noted by the authors. "
            "Focus on actual technical or methodological constraints discussed in the paper."
        ),
    )

    referenced_foundational_work: List[str] = Field(
        default_factory=list,
        description=(
            "4 to 8 key foundational or most-cited works from the REFERENCES SECTION, formatted as "
            "'First Author et al. (Year). Title. Venue'. Prioritize seminal works and works directly compared in the text."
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