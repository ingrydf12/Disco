import type { PaperAnalysis } from "./PaperAnalysis.types";

export type StreamEvent =
  | { status: "progress"; message: string }
  | { status: "complete"; data: PaperAnalysis }
  | { status: "error"; message: string };
