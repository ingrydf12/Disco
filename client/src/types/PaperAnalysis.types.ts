import type { ReviewType } from "./LiteratureReviewType.types";

export type PaperAnalysis = {
  paper_id: string;
  review_type: ReviewType;
  title: string | null;
  year: number | null;
  authors: string[];
  core_methodology: string;
  concepts_and_keywords: string[];
  datasets_used: string[];
  main_findings: string[];
  limitations: string[];
  referenced_foundational_work: string[];
  from_cache?: boolean;
};