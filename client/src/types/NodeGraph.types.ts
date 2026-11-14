// update this for fields to upgrade
export interface GraphNode {
  id: string;
  name: string;
  group: "paper" | "dataset" | "methodology" | "reference";
}

export interface GraphLink {
  source: string;
  target: string;
  relation: string;
}

export interface KnowledgeGraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}
