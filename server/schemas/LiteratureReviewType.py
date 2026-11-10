from enum import Enum

class ReviewType(str, Enum):
    NARRATIVE = "narrative"  # Broad overview, general themes, historical context
    INVESTIGATIVE = (
        "investigative"  # Deep dive into datasets, specific methods, and benchmarks
    )
    SYSTEMATIC = "systematic"  # Rigorous inclusion/exclusion criteria, bias analysis, and strict methodology tracking


PROMPTS = {
    ReviewType.NARRATIVE: "Extract broad themes, general historical background, and high-level summaries suitable for a narrative overview.",
    ReviewType.INVESTIGATIVE: "Focus heavily on technical specifications, unique datasets, performance metrics, and exact algorithmic mechanisms.",
    ReviewType.SYSTEMATIC: "Extract rigorous experimental design, explicit inclusion parameters, potential research biases, quantitative results, and limitations.",
}
