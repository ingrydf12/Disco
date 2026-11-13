import type { KnowledgeGraphData } from "../types/NodeGraph.types";
import { apiFetch } from "./api";

const TIMEOUT_MS = 15_000;

export async function fetchKnowledgeGraph(
  signal?: AbortSignal,
): Promise<KnowledgeGraphData> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const response = await apiFetch("/graph", {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(
        `Falha ao carregar o grafo: ${response.status} ${response.statusText}`,
      );
    }

    return (await response.json()) as KnowledgeGraphData;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      if (signal?.aborted) throw err;
      throw new Error("Tempo esgotado ao carregar o grafo.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
