from pydantic import BaseModel, Field
from typing import List, Optional

class PaperAnalysis(BaseModel):
    title: Optional[str] = None
    authors: List[str] = Field(default_factory=list)
    core_methodology: str = ""
    datasets_used: List[str] = Field(default_factory=list)
    main_findings: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    referenced_foundational_work: List[str] = Field(default_factory=list)
