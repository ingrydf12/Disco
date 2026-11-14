import type { PaperAnalysis } from "@/types/PaperAnalysis.types";
import type { ReviewType } from "@/types/LiteratureReviewType.types";
import type { StreamEvent } from "@/types/SystemStreamEvents.types";

const SSE_DATA_PREFIX = "data: ";

function parseEvent(line: string): StreamEvent | null {
  if (!line.startsWith(SSE_DATA_PREFIX)) return null;
  try {
    return JSON.parse(line.slice(SSE_DATA_PREFIX.length)) as StreamEvent;
  } catch {
    console.warn("[extract] malformed SSE frame:", line);
    return null;
  }
}

export interface ExtractPaperOptions {
  file: File;
  reviewType: ReviewType;
  onProgress?: (message: string) => void;
  signal?: AbortSignal;
}

export async function extractPaperWithStream({
  file,
  reviewType,
  onProgress,
  signal,
}: ExtractPaperOptions): Promise<PaperAnalysis> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("review_type", reviewType);

  const response = await fetch(
    `${import.meta.env.VITE_API_LOCAL_ENV}/extract`,
    {
      method: "POST",
      body: formData,
      signal,
      headers: { Accept: "text/event-stream" },
    },
  );

  if (!response.ok || !response.body) {
    throw new Error(`Server error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: PaperAnalysis | null = null;
  let streamCompleted = false;

  try {
    while (!streamCompleted) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";

      for (const frame of frames) {
        const event = parseEvent(frame);
        if (!event) continue;

        switch (event.status) {
          case "progress":
            onProgress?.(event.message);
            break;
          /*           case "warning":
            onWarning?.(event.message);
            break; */
          case "complete":
            finalResult = event.data;
            streamCompleted = true;
            break;
          case "error":
            throw new Error(event.message);
        }

        if (streamCompleted) break;
      }
    }
  } finally {
    if (!streamCompleted || signal?.aborted) {
      await reader.cancel().catch(() => {});
    } else {
      await reader.cancel().catch(() => {});
    }
    reader.releaseLock();
  }

  if (!finalResult) throw new Error("Stream closed without final result.");
  return finalResult;
}
