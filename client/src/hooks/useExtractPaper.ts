import { useCallback, useEffect, useRef, useState } from "react";
import { extractPaperWithStream } from "../services/integration";
import type { PaperAnalysis } from "@/types/PaperAnalysis.types";
import type { ReviewType } from "@/types/LiteratureReviewType.types";

interface ExtractionError {
  title: string;
  description: string;
}

interface UseExtractPaperResult {
  loading: boolean;
  status: string;
  result: PaperAnalysis | null;
  error: ExtractionError | null;
  run: (file: File, reviewType: ReviewType) => Promise<void>;
  cancel: () => void;
  reset: () => void;
}

export function useExtractPaper(): UseExtractPaperResult {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<PaperAnalysis | null>(null);
  const [error, setError] = useState<ExtractionError | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (file: File, reviewType: ReviewType) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setResult(null);
    setStatus("");

    try {
      const data = await extractPaperWithStream({
        file,
        reviewType,
        onProgress: setStatus,
        signal: controller.signal,
      });

      if (!controller.signal.aborted) setResult(data);
    } catch (err: unknown) {
      if (controller.signal.aborted) return; // cancelado pelo usuario
      const message =
        err instanceof Error ? err.message : "Ocorreu um erro inesperado";
      setError({ title: "Falha na extração", description: message });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStatus("");
    setResult(null);
    setError(null);
  }, []);

  // cleanup
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  return { loading, status, result, error, run, cancel, reset };
}
