import type { ReviewType } from "./LiteratureReviewType.types";

export type PaperAnalysis = {
  title: string | null;
  authors: string[];
  core_methodology: string | null;
  datasets_used: string[];
  referenced_foundational_work: string[];
  main_findings: string[];
  limitations: string[];
  raw?: unknown;
  review_type?: ReviewType;
};