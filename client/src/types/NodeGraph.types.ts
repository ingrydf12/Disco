import type { ReviewType } from "./LiteratureReviewType.types";

export type GraphNodeGroup =
  | "paper"
  | "dataset"
  | "concept"
  | "foundational_work"
  | "author"
  | "methodology"
  | "reference";

export type GraphRelation =
  | "uses_dataset"
  | "explores_concept"
  | "cites"
  | "authored_by"
  | (string & {});

export interface GraphNode {
  id: string;
  name: string;
  group: GraphNodeGroup;
  paper_id?: string;
  review_type?: ReviewType;
}

export interface GraphLink {
  source: string;
  target: string;
  relation: GraphRelation;
  run_id?: number;
}

export interface KnowledgeGraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}