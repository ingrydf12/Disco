import type { PaperAnalysis } from "./PaperAnalysis.types";

export type StreamEvent =
  | { status: "progress"; message: string; from_cache?: boolean }
  | { status: "complete"; data: PaperAnalysis }
  | { status: "error"; message: string };
