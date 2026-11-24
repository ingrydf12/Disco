import type { ReviewType } from "./LiteratureReviewType.types";
import type { PaperAnalysis } from "./PaperAnalysis.types";

export interface ThreadPaperSummary {
  paper_id: string;
  title: string;
  year: number | null;
  authors: string[];
  review_type: ReviewType;
  analysis: PaperAnalysis;
}

export interface ThreadDetail {
  id: number;
  title: string | null;
  review_type: string;
  updated_at: string;
  papers: ThreadPaperSummary[];
}
