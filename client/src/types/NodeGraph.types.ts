import type { ReviewType } from "./LiteratureReviewType.types";

export interface GraphNode {
  id: string;
  name: string;
  group: "paper" | "dataset" | "methodology" | "reference";
  paper_id?: string;
  review_type?: ReviewType;
}

export interface GraphLink {
  source: string;
  target: string;
  relation: string;
  run_id?: number;
}

export interface KnowledgeGraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}