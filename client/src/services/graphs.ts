import type { KnowledgeGraphData } from "../types/NodeGraph.types";

const BASE_URL = import.meta.env.VITE_API_LOCAL_ENV;
const TIMEOUT_MS = 15_000;

export async function fetchKnowledgeGraph(
  signal?: AbortSignal,
): Promise<KnowledgeGraphData> {
  if (!BASE_URL) throw new Error("VITE_API_LOCAL_ENV não configurada.");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  if (signal) {
    if (signal.aborted) controller.abort();
    else
      signal.addEventListener("abort", () => controller.abort(), {
        once: true,
      });
  }

  try {
    const response = await fetch(`${BASE_URL}/graph`, {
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
