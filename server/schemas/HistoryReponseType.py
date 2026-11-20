from datetime import datetime, timezone
from typing import Any, List, Literal, Optional
from pydantic import BaseModel, Field
from schemas.GenericalReviewType import ReviewType

Role = Literal["system", "user", "assistant", "tool"]

class ChatMessage(BaseModel):
    id: Optional[int] = None
    role: Role
    content: str = ""
    model: Optional[str] = None
    prompt_tokens: Optional[int] = None
    completion_tokens: Optional[int] = None
    latency_ms: Optional[int] = None  # green software / desempenho
    from_cache: bool = False  # green software / uso de cache
    tool_name: Optional[str] = None
    tool_call_id: Optional[str] = None
    cited_paper_ids: List[int] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatThread(BaseModel):
    id: int
    title: Optional[str] = None
    review_type: ReviewType = ReviewType.NARRATIVE
    archived: bool = False
    created_at: str
    updated_at: str
    messages: list[ChatMessage] = Field(default_factory=list)
    meta: dict[str, Any] = Field(default_factory=dict)
    paper_ids: list[str] = Field(default_factory=list)
    papers: list[ThreadPaperItem] = Field(default_factory=list)

class ThreadPaperItem(BaseModel):
    paper_id: str
    title: str
    year: Optional[int] = None
    authors: list[str] = Field(default_factory=list)
    review_type: ReviewType = ReviewType.NARRATIVE
    added_at: Optional[str] = None
    analysis: dict[str, Any] = Field(default_factory=dict)

class CreateThreadRequest(BaseModel):
    title: Optional[str] = None
    review_type: ReviewType = ReviewType.NARRATIVE
    meta: dict[str, Any] = Field(default_factory=dict)