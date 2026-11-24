import type { KnowledgeGraphData } from "../types/NodeGraph.types";
import { apiFetch } from "./api";

const TIMEOUT_MS = 15_000;

export interface FetchGraphOptions {
  threadId?: number;
  signal?: AbortSignal;
}

export async function fetchKnowledgeGraph({
  threadId,
  signal,
}: FetchGraphOptions = {}): Promise<KnowledgeGraphData> {
  const timeoutController = new AbortController();
  const timeout = setTimeout(() => timeoutController.abort(), TIMEOUT_MS);

  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  const query = threadId !== undefined ? `?thread_id=${threadId}` : "";

  try {
    const response = await apiFetch(`/graph${query}`, {
      signal: combinedSignal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      let detail = `Erro ${response.status} ao carregar o grafo.`;
      try {
        const errBody = (await response.json()) as {
          detail?: string | { message?: string; action?: string };
        };
        if (typeof errBody.detail === "string") {
          detail = errBody.detail;
        } else if (errBody.detail?.message) {
          detail = errBody.detail.action
            ? `${errBody.detail.message} ${errBody.detail.action}`
            : errBody.detail.message;
        }
      } catch {
        // mensagem da API padrao
      }
      throw new Error(detail);
    }

    const data = (await response.json()) as Partial<KnowledgeGraphData>;
    return {
      nodes: Array.isArray(data.nodes) ? data.nodes : [],
      links: Array.isArray(data.links) ? data.links : [],
    };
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
