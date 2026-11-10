import type { PaperAnalysis } from "../interfaces/PaperAnalysis.types";

export type ReviewType = 'narrative' | 'investigative' | 'systematic';

export async function extractPaperWithStream(
  file: File, 
  reviewType: ReviewType,
  onProgress: (message: string) => void
): Promise<PaperAnalysis> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("review_type", reviewType);

  const response = await fetch(`${process.env.API_LOCAL_ENV}/extract`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok || !response.body) {
    throw new Error(`Server error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: PaperAnalysis | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const event = JSON.parse(line.replace("data: ", ""));
        if (event.status === "progress") onProgress(event.message);
        else if (event.status === "complete") finalResult = event.data;
        else if (event.status === "error") throw new Error(event.message);
      }
    }
  }

  if (!finalResult) throw new Error("Stream closed without final result.");
  return finalResult;
}