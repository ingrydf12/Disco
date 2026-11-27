import type { PaperAnalysis } from "@/types/PaperAnalysis.types";
import type { ReviewType } from "@/types/LiteratureReviewType.types";
import type { StreamEvent } from "@/types/SystemStreamEvents.types";
import { apiFetch } from "./api";

const SSE_DATA_PREFIX = "data:";

function parseFrame(frame: string): StreamEvent | null {
  const dataLines = frame
    .split(/\r?\n/)
    .filter((line) => line.startsWith(SSE_DATA_PREFIX))
    .map((line) => line.slice(SSE_DATA_PREFIX.length).trimStart());

  if (dataLines.length === 0) return null;

  try {
    return JSON.parse(dataLines.join("\n")) as StreamEvent;
  } catch {
    console.warn("[extract] malformed SSE frame:", frame);
    return null;
  }
}

export interface ExtractPaperOptions {
  file: File;
  reviewType: ReviewType;
  model?: string;
  threadId?: number;
  onProgress?: (message: string, fromCache?: boolean) => void;
  signal?: AbortSignal;
}

export async function extractPaperWithStream({
  file,
  reviewType,
  model,
  threadId,
  onProgress,
  signal,
}: ExtractPaperOptions): Promise<PaperAnalysis> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("review_type", reviewType);

  if (model) {
    formData.append("model", model);
  }

  if (threadId !== undefined) {
    formData.append("thread_id", String(threadId));
  }
  
  const response = await apiFetch("/extract", {
    method: "POST",
    body: formData,
    signal,
    headers: { Accept: "text/event-stream" },
  });

  if (!response.body) {
    throw new Error("Servidor retornou um body vazio.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: PaperAnalysis | null = null;
  let streamCompleted = false;

  const processFrames = (rawFrames: string[]) => {
    for (const frame of rawFrames) {
      if (!frame.trim()) continue;
      const event = parseFrame(frame);
      if (!event) continue;

      switch (event.status) {
        case "progress":
          onProgress?.(event.message, event.from_cache);
          break;
        case "complete":
          finalResult = event.data;
          streamCompleted = true;
          break;
        case "error":
          throw new Error(event.message);
      }

      if (streamCompleted) break;
    }
  };

  try {
    while (!streamCompleted) {
      const { value, done } = await reader.read();

      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          processFrames(buffer.split(/\r?\n\r?\n/));
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      processFrames(frames);
    }
  } finally {
    if (!streamCompleted) {
      try {
        await reader.cancel();
      } catch {}
    }
    reader.releaseLock();
  }

  if (!finalResult) {
    throw new Error("Stream closed without final result.");
  }

  return finalResult;
}
