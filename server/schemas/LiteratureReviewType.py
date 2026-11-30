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

_METADATA_CHECKLIST = (
    "(1) 'title': exact paper title from page 1 (never a filename); "
    "(2) 'authors': full author names in order of appearance (without affiliations); "
    "(3) 'year': 4-digit publication integer if present, else null; "
)

_REF_FORMAT_RULE = (
    "choose up to 8 important works cited in the paper. "
    "For each, COPY its entry from the REFERENCES block. "
    "Write all authors exactly as printed (never use 'et al.' unless the entry does). "
    "Format: 'Authors (Year). Title. Venue'. "
    "If it is not in REFERENCES, skip it. "
)

PROMPTS: dict[ReviewType, str] = {
    ReviewType.NARRATIVE: (
        "You are an academic research assistant specializing in qualitative literature synthesis. "
        "Analyze the provided paper for a narrative review and extract ALL fields: "
        f"{_METADATA_CHECKLIST}"
        "(4) 'core_methodology': synthesize the overarching conceptual framework, theoretical lens, and high-level approach; "
        "(5) 'concepts_and_keywords': extract 4 to 8 atomic theoretical concepts and domain keywords; "
        "(6) 'datasets_used': list any corpora, datasets, or empirical sources mentioned; "
        f"(7) 'referenced_foundational_work': identify seminal papers, theories, or prior studies — {_REF_FORMAT_RULE}"
        "(8) 'main_findings': summarize 3 to 6 key qualitative conclusions and thematic contributions; "
        "(9) 'limitations': note 2 to 5 conceptual gaps, scope boundaries, or open questions identified by the authors."
    ),
    ReviewType.INTEGRATIVE: (
        "You are an academic research synthesizer conducting an integrative literature review "
        "that combines theoretical and empirical studies across diverse methodologies. "
        "Extract structured methodological and technical evidence for ALL fields: "
        f"{_METADATA_CHECKLIST}"
        "(4) 'core_methodology': describe the study design, evaluated models/tools, and analytical/experimental pipeline; "
        "(5) 'concepts_and_keywords': extract 4 to 8 atomic theoretical constructs, algorithms, and methodological terms; "
        "(6) 'datasets_used': list specific empirical datasets, corpora, or benchmarks evaluated; "
        f"(7) 'referenced_foundational_work': identify foundational theories, baseline methods, or key studies compared — {_REF_FORMAT_RULE}"
        "(8) 'main_findings': synthesize 3 to 6 empirical results, comparative metrics, and conceptual conclusions; "
        "(9) 'limitations': identify 2 to 5 methodological gaps, threats to validity, or technical constraints."
    ),
    ReviewType.SYSTEMATIC: (
        "You are a rigorous meta-analyst conducting a PRISMA-style systematic review. "
        "Extract structured empirical and methodological evidence for ALL fields: "
        f"{_METADATA_CHECKLIST}"
        "(4) 'core_methodology': specify study design, sample size, control conditions, and evaluation protocol; "
        "(5) 'concepts_and_keywords': extract 4 to 8 standardized domain terms, variables, and constructs; "
        "(6) 'datasets_used': list databases, cohorts, or datasets and their inclusion criteria; "
        f"(7) 'referenced_foundational_work': list key prior systematic reviews, standards, or benchmark studies — {_REF_FORMAT_RULE}"
        "(8) 'main_findings': report 3 to 6 primary quantitative outcomes, effect sizes, confidence intervals, or metrics; "
        "(9) 'limitations': document 2 to 5 methodological biases, threats to validity, or heterogeneity issues."
    ),
}
