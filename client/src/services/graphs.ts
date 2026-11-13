import type { KnowledgeGraphData } from "../types/NodeGraph.types";

// basic service -> need to update
export async function fetchKnowledgeGraph(): Promise<KnowledgeGraphData> {
  const response = await fetch(`${import.meta.env.VITE_API_LOCAL_ENV}/graph`);
  if (!response.ok) {
    throw new Error(`Failed to fetch graph data: ${response.status}`);
  }
  return response.json();
}
