from enum import Enum
from dataclasses import dataclass
from typing import List, Literal, Optional, Callable

FieldKind = Literal["str", "list"]

@dataclass(frozen=True)
class FieldSpec:
    candidates: List[str]
    kind: FieldKind = "str"
    derive: Optional[Callable[[dict, object], object]] = None

@dataclass(frozen=True)
class ReviewSchema:
    fields: dict[str, FieldSpec]

class ReviewType(str, Enum):
    NARRATIVE = "narrative"
    INVESTIGATIVE = "investigative"
    SYSTEMATIC = "systematic"