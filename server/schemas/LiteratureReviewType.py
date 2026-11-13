from schemas.GenericalReviewType import FieldSpec, ReviewType, ReviewSchema

SCHEMAS: dict[ReviewType, ReviewSchema] = {
    ReviewType.NARRATIVE: ReviewSchema(fields={
        "title":        FieldSpec(["title"], "str"),
        "authors":      FieldSpec(["authors", "author"], "list"),
        "core_methodology": FieldSpec(
            ["core_methodology", "broad_themes", "high_level_summary"], "str"),
        "datasets_used":    FieldSpec(["datasets_used", "datasets"], "list"),
        "referenced_foundational_work":
                        FieldSpec(["referenced_foundational_work",
                                   "historical_background", "references"], "list"),
        "main_findings":    FieldSpec(["main_findings", "broad_themes"], "list"),
        "limitations":      FieldSpec(["limitations"], "list"),
    }),

    ReviewType.INVESTIGATIVE: ReviewSchema(fields={
        "title":        FieldSpec(["title"], "str"),
        "authors":      FieldSpec(["authors", "author"], "list"),
        "core_methodology": FieldSpec(
            ["core_methodology", "algorithmic_mechanisms",
             "technical_specifications"], "str"),
        "datasets_used":    FieldSpec(
            ["datasets_used", "unique_datasets", "datasets"], "list"),
        "referenced_foundational_work":
                        FieldSpec(["referenced_foundational_work",
                                   "references", "related_work"], "list"),
        "main_findings":    FieldSpec(
            ["main_findings", "performance_metrics"], "list"),
        "limitations":      FieldSpec(["limitations"], "list"),
    }),

    ReviewType.SYSTEMATIC: ReviewSchema(fields={
        "title":        FieldSpec(["title"], "str"),
        "authors":      FieldSpec(["authors", "author"], "list"),
        "core_methodology": FieldSpec(
            ["core_methodology", "experimental_design"], "str"),
        "datasets_used":    FieldSpec(
            ["datasets_used", "datasets", "inclusion_parameters"], "list"),
        "referenced_foundational_work":
                        FieldSpec(["referenced_foundational_work",
                                   "references"], "list"),
        "main_findings":    FieldSpec(
            ["main_findings", "quantitative_results"], "list"),
        "limitations":      FieldSpec(
            ["limitations", "methodological_limitations", "research_biases"], "list"),
    }),
}

PROMPTS: dict[ReviewType, str] = {
    ReviewType.NARRATIVE: (
        "You are an academic research assistant specializing in qualitative synthesis. "
        "Analyze the provided text for a broad narrative literature review. "
        "Focus on core conceptual themes, historical evolution, and a high-level summary. "
        "Do not include granular code snippets, raw statistical tables, or deep methodological critiques. "
        "Rely strictly on the provided text."
    ),
    ReviewType.INVESTIGATIVE: (
        "You are a technical research auditor and computer scientist. "
        "Dissect the underlying mechanics of the provided text. "
        "Focus on hardware/software/architectural specifications, dataset names and sizes, "
        "exact benchmark scores/speedups/error rates with numbers, and step-by-step algorithmic mechanisms. "
        "Omit general introductory fluff or broad historical background."
    ),
    ReviewType.SYSTEMATIC: (
        "You are a rigorous meta-analyst conducting a systematic review (PRISMA-style). "
        "Extract empirical and methodological data from the provided text. "
        "Focus on experimental design (study type, controls, sample size, duration), "
        "inclusion/eligibility criteria, primary statistical outcomes (effect sizes, p-values), "
        "and methodological limitations or biases. Be objective, concise, and critical."
    ),
}
