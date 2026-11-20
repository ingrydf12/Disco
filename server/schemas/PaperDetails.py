from enum import Enum
from typing import Any, List, Optional
from pydantic import BaseModel, Field, field_validator
from schemas.GenericalReviewType import ReviewType

class PaperAnalysis(BaseModel):
    paper_id: Optional[str] = None
    review_type: ReviewType = ReviewType.NARRATIVE
    title: Optional[str] = None
    year: Optional[int] = None
    authors: List[str] = Field(default_factory=list)
    
    core_methodology: str = ""
    
    concepts_and_keywords: List[str] = Field(default_factory=list)
    datasets_used: List[str] = Field(default_factory=list)
    main_findings: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    referenced_foundational_work: List[str] = Field(default_factory=list)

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
        invalid = {"n/a", "none", "not mentioned", "não especificado", "null", "-"}
        return [
            str(item).strip()
            for item in v
            if str(item).strip() and str(item).strip().lower() not in invalid
        ]