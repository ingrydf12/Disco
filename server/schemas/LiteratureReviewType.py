from schemas.GenericalReviewType import FieldSpec, ReviewType, ReviewSchema

SCHEMAS: dict[ReviewType, ReviewSchema] = {

    # ── NARRATIVE ─────────────────────────────────────────────
    # prompt devolve: broad_themes, historical_background, high_level_summary
    ReviewType.NARRATIVE: ReviewSchema(fields={
        "title":        FieldSpec(["title"], "str"),
        "authors":      FieldSpec(["authors", "author"], "list"),
        # método = tema conceitual principal (1º broad_theme), fallback summary
        "core_methodology": FieldSpec(
            ["core_methodology", "broad_themes", "high_level_summary"], "str"),
        "datasets_used":    FieldSpec(["datasets_used", "datasets"], "list"),
        "referenced_foundational_work":
                        FieldSpec(["referenced_foundational_work",
                                   "historical_background", "references"], "list"),
        "main_findings":    FieldSpec(["main_findings", "broad_themes"], "list"),
        "limitations":      FieldSpec(["limitations"], "list"),
    }),

    # ── INVESTIGATIVE ─────────────────────────────────────────
    # prompt devolve: technical_specifications, unique_datasets,
    #                  performance_metrics, algorithmic_mechanisms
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

    # ── SYSTEMATIC ────────────────────────────────────────────
    # prompt devolve: experimental_design, inclusion_parameters,
    #                  quantitative_results, research_biases,
    #                  methodological_limitations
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
        # junta as duas fontes de limitação do prompt
        "limitations":      FieldSpec(
            ["limitations", "methodological_limitations", "research_biases"], "list"),
    }),
}

PROMPTS = {
    ReviewType.NARRATIVE: (
        "You are an academic research assistant specializing in qualitative synthesis. "
        "Analyze the provided text and extract content suitable for a broad narrative literature review. "
        "Output your response strictly in valid JSON with the following keys:\n"
        '- "broad_themes": [list of core conceptual themes]\n'
        '- "historical_background": [string summarizing context or evolution]\n'
        '- "high_level_summary": [concise 2-3 sentence overview]\n'
        "Constraint: Do not include granular code snippets, raw statistical tables, or deep methodological critiques. "
        "Rely strictly on the provided text."
    ),
    ReviewType.INVESTIGATIVE: (
        "You are a technical research auditor and computer scientist. "
        "Analyze the provided text and dissect the underlying mechanics. "
        "Output your response strictly in valid JSON with the following keys:\n"
        '- "technical_specifications": [list of hardware, software, or architectural specs]\n'
        '- "unique_datasets": [names, sizes, or descriptions of data used]\n'
        '- "performance_metrics": [exact benchmark scores, speedups, or error rates with numbers]\n'
        '- "algorithmic_mechanisms": [step-by-step or mathematical/logic breakdown of the method]\n'
        "Constraint: Omit general introductory fluff or broad historical background. "
        "If a metric or dataset is not explicitly stated in the text, return 'Not reported'."
    ),
    ReviewType.SYSTEMATIC: (
        "You are a rigorous meta-analyst conducting a systematic review (PRISMA-style). "
        "Extract methodological and empirical data from the provided text. "
        "Output your response strictly in valid JSON with the following keys:\n"
        '- "experimental_design": [study type, control conditions, sample size, duration]\n'
        '- "inclusion_parameters": [explicit eligibility or selection criteria]\n'
        '- "quantitative_results": [primary effect sizes, p-values, or statistical outcomes]\n'
        '- "research_biases": [confounders, funding sources, or self-reported limitations]\n'
        '- "methodological_limitations": [sample constraints, validity issues, or missing controls]\n'
        "Constraint: Be objective, concise, and critical. Do not extrapolate beyond the stated findings."
    ),
}
