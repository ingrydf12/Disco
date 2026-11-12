from pydantic import BaseModel, Field
from typing import List, Optional

class SharedAnalysis(BaseModel):
    title: Optional[str] = Field(default=None, description="Title of the paper, if identifiable")
    core_methodology: str = Field(..., description="Primary algorithms, frameworks, or methodologies proposed or used")
    datasets_used: List[str] = Field(default_factory=list, description="Names of specific datasets, benchmarks, or data sources referenced")
    main_findings: List[str] = Field(default_factory=list, description="Key results, metrics, or experimental conclusions")
    limitations: List[str] = Field(default_factory=list, description="Explicitly stated limitations, bottlenecks, or future work")
    referenced_foundational_work: List[str] = Field(
        default_factory=list, 
        description="Key prior methods or authors that this paper explicitly builds upon or compares against"
    )

# todo: criar o modelo pra chaves opcionais que vem dependendo do tipo escolhido, com mais ou menos detalhes
class PaperAnalysis(BaseModel):
    title: Optional[str] = Field(default=None, description="Title of the paper, if identifiable")
    author: List[str] = Field(default_factory=list, description="Authors of the paper")
    core_methodology: str = Field(..., description="Primary algorithms, frameworks, or methodologies proposed or used")
    datasets_used: List[str] = Field(default_factory=list, description="Names of specific datasets, benchmarks, or data sources referenced")
    main_findings: List[str] = Field(default_factory=list, description="Key results, metrics, or experimental conclusions")
    limitations: List[str] = Field(default_factory=list, description="Explicitly stated limitations, bottlenecks, or future work")
    referenced_foundational_work: List[str] = Field(
        default_factory=list, 
        description="Key prior methods or authors that this paper explicitly builds upon or compares against"
    )

CATEGORIES = [
    "abstract",
    "introduction",
    "related_work",
    "methodology",
    "experiments",
    "results",
    "discussion",
    "conclusion",
    "limitations",
    "references",
    "other",
]