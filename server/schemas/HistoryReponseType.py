from dataclasses import dataclass, field
from typing import Literal, Optional

Role = Literal["system", "user", "assistant", "tool"]

@dataclass
class ChatMessage:
    role: Role
    content: str = ""
    model: Optional[str] = None
    prompt_tokens: Optional[int] = None
    completion_tokens: Optional[int] = None
    tool_name: Optional[str] = None
    tool_call_id: Optional[str] = None
    created_at: Optional[str] = None
    id: Optional[int] = None

@dataclass
class ChatThread:
    title: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    archived: bool = False
    id: Optional[int] = None
    messages: list[ChatMessage] = field(default_factory=list)
    meta: dict[str, str] = field(default_factory=dict)
    paper_ids: list[int] = field(default_factory=list)
