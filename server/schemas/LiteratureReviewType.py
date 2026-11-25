from schemas.GenericalReviewType import FieldSpec, ReviewType, ReviewSchema

_COMMON_METADATA_FIELDS: dict[str, FieldSpec] = {
    "title": FieldSpec(["title", "paper_title"], "str"),
    "year": FieldSpec(["year", "publication_year", "date"], "int"),
    "authors": FieldSpec(["authors", "author"], "list"),
    "concepts_and_keywords": FieldSpec(
        ["concepts_and_keywords", "keywords", "concepts", "key_terms"],
        "list",
    ),
}

SCHEMAS: dict[ReviewType, ReviewSchema] = {
    ReviewType.NARRATIVE: ReviewSchema(
        fields={
            **_COMMON_METADATA_FIELDS,
            "core_methodology": FieldSpec(
                ["core_methodology", "broad_themes", "high_level_summary"],
                "str",
            ),
            "datasets_used": FieldSpec(
                ["datasets_used", "datasets"],
                "list",
            ),
            "referenced_foundational_work": FieldSpec(
                [
                    "referenced_foundational_work",
                    "historical_background",
                    "references",
                    "seminal_works",
                ],
                "list",
            ),
            "main_findings": FieldSpec(
                ["main_findings", "broad_themes", "key_insights"],
                "list",
            ),
            "limitations": FieldSpec(
                ["limitations", "open_challenges"],
                "list",
            ),
        }
    ),
    ReviewType.INTEGRATIVE: ReviewSchema(
        fields={
            **_COMMON_METADATA_FIELDS,
            "core_methodology": FieldSpec(
                [
                    "core_methodology",
                    "algorithmic_mechanisms",
                    "technical_specifications",
                    "architecture",
                ],
                "str",
            ),
            "datasets_used": FieldSpec(
                ["datasets_used", "unique_datasets", "datasets", "benchmarks"],
                "list",
            ),
            "referenced_foundational_work": FieldSpec(
                [
                    "referenced_foundational_work",
                    "baseline_methods",
                    "references",
                    "related_work",
                ],
                "list",
            ),
            "main_findings": FieldSpec(
                ["main_findings", "performance_metrics", "empirical_results"],
                "list",
            ),
            "limitations": FieldSpec(
                ["limitations", "failure_modes", "computational_bottlenecks"],
                "list",
            ),
        }
    ),
    ReviewType.SYSTEMATIC: ReviewSchema(
        fields={
            **_COMMON_METADATA_FIELDS,
            "core_methodology": FieldSpec(
                [
                    "core_methodology",
                    "experimental_design",
                    "study_protocol",
                ],
                "str",
            ),
            "datasets_used": FieldSpec(
                [
                    "datasets_used",
                    "datasets",
                    "data_sources",
                    "inclusion_parameters",
                ],
                "list",
            ),
            "referenced_foundational_work": FieldSpec(
                [
                    "referenced_foundational_work",
                    "prior_reviews",
                    "references",
                ],
                "list",
            ),
            "main_findings": FieldSpec(
                ["main_findings", "quantitative_results", "statistical_outcomes"],
                "list",
            ),
            "limitations": FieldSpec(
                [
                    "limitations",
                    "methodological_limitations",
                    "research_biases",
                ],
                "list",
            ),
        }
    ),
}

_JSON_DISCIPLINE_RULES = (
    "Return ONLY valid JSON matching the target schema—no markdown fences, no commentary. "
    "Use exact, atomic entity names in lists (e.g., 'ImageNet-1K', 'Transformer') so they can be linked in a knowledge graph. "
    "Extract 'year' as a 4-digit integer if present, or null if absent. "
    "Never fabricate information not supported by the text; use [] or '' when omitted."
)

PROMPTS: dict[ReviewType, str] = {
    ReviewType.NARRATIVE: (
        "You are an academic research assistant specializing in qualitative literature synthesis. "
        "Analyze the provided paper for a narrative review: "
        "(1) 'core_methodology': synthesize the overarching conceptual framework, theoretical lens, and high-level approach; "
        "(2) 'concepts_and_keywords': extract core theoretical concepts and domain keywords; "
        "(3) 'datasets_used': list any corpora, datasets, or empirical sources mentioned; "
        "(4) 'referenced_foundational_work': identify seminal papers, theories, or authors cited as theoretical foundations (e.g., 'Author et al., Year'); "
        "(5) 'main_findings': summarize key qualitative conclusions and thematic contributions; "
        "(6) 'limitations': note conceptual gaps or open questions identified by the authors. "
        f"{_JSON_DISCIPLINE_RULES}"
    ),
    ReviewType.INTEGRATIVE: (
        "You are an academic research synthesizer conducting an integrative literature review "
        "that combines theoretical and empirical studies across diverse methodologies. "
        "Extract structured methodological and technical evidence: "
        "(1) 'core_methodology': describe the study design, theoretical or algorithmic approach, and analytical/technical pipeline; "
        "(2) 'concepts_and_keywords': extract core theoretical constructs, algorithms, and methodological terms; "
        "(3) 'datasets_used': list empirical data sources, corpora, or benchmarks analyzed; "
        "(4) 'referenced_foundational_work': identify foundational theories, baseline methods, or key studies integrated (e.g., 'Author et al., Year'); "
        "(5) 'main_findings': synthesize empirical results, performance metrics, and conceptual conclusions; "
        "(6) 'limitations': identify methodological gaps, constraints, or areas of controversy. "
        f"{_JSON_DISCIPLINE_RULES}"
    ),
    ReviewType.SYSTEMATIC: (
        "You are a rigorous meta-analyst conducting a PRISMA-style systematic review. "
        "Extract structured empirical and methodological evidence: "
        "(1) 'core_methodology': specify study design, sample size, control conditions, and evaluation protocol; "
        "(2) 'concepts_and_keywords': extract standardized domain terms, variables, and constructs; "
        "(3) 'datasets_used': list databases, cohorts, or datasets and their inclusion criteria; "
        "(4) 'referenced_foundational_work': list key prior systematic reviews, standards, or benchmark studies cited; "
        "(5) 'main_findings': report primary quantitative outcomes, effect sizes, confidence intervals, or p-values; "
        "(6) 'limitations': document methodological biases, threats to validity, or heterogeneity issues. "
        f"{_JSON_DISCIPLINE_RULES}"
    ),
}
