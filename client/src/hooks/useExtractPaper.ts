import { useCallback, useEffect, useRef, useState } from "react";
import { extractPaperWithStream } from "../services/extract";
import type { PaperAnalysis } from "@/types/PaperAnalysis.types";
import type { ReviewType } from "@/types/LiteratureReviewType.types";
import { useSoundNotification } from "./useSoundNotification";

interface ExtractionError {
  title: string;
  description: string;
}

interface UseExtractPaperResult {
  loading: boolean;
  status: string;
  result: PaperAnalysis | null;
  error: ExtractionError | null;
  run: (
    file: File,
    reviewType: ReviewType,
    threadId?: number,
    selectedModel?: string,
  ) => Promise<PaperAnalysis | null>;
  cancel: () => void;
  reset: () => void;
}

function hasSemanticContent(data: PaperAnalysis | null): boolean {
  if (!data) return false;

  const semanticFields: unknown[] = [
    data.title,
    data.authors,
    data.core_methodology,
    data.concepts_and_keywords,
    data.datasets_used,
    data.main_findings,
    data.limitations,
    data.referenced_foundational_work,
  ];

  return semanticFields.some(
    (v) => v != null && v !== "" && (!Array.isArray(v) || v.length > 0),
  );
}

export function useExtractPaper(): UseExtractPaperResult {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<PaperAnalysis | null>(null);
  const [error, setError] = useState<ExtractionError | null>(null);
  const { playSound } = useSoundNotification();

  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(
    async (
      file: File,
      reviewType: ReviewType,
      threadId?: number,
      selectedModel?: string,
    ): Promise<PaperAnalysis | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      setResult(null);
      setStatus("Iniciando leitura do documento...");

      try {
        const data = await extractPaperWithStream({
          file,
          reviewType,
          model: selectedModel,
          threadId,
          onProgress: (msg, fromCache) => {
            if (abortRef.current === controller) {
              setStatus(fromCache ? `${msg} (cache local)` : msg);
            }
          },
          signal: controller.signal,
        });

        if (abortRef.current !== controller) return null;

        if (!hasSemanticContent(data)) {
          setError({
            title: "Extração vazia",
            description:
              "Nenhum campo semântico foi extraído. Tente outro PDF ou verifique o Ollama.",
          });
          setStatus("");
          playSound("error");
          return null;
        }

        setResult(data);
        playSound("success");
        setStatus(
          data.from_cache
            ? "Análise carregada do cache local."
            : "Análise concluída com sucesso.",
        );
        return data;
      } catch (err: unknown) {
        if (abortRef.current !== controller) return null;

        if (err instanceof DOMException && err.name === "AbortError") {
          setStatus("Análise cancelada pelo usuário.");
          return null;
        }

        const message =
          err instanceof Error ? err.message : "Ocorreu um erro inesperado";
        setError({ title: "Falha na extração", description: message });
        setStatus("");
        playSound("error");
        return null;
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [playSound],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStatus("Análise cancelada pelo usuário.");
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStatus("");
    setResult(null);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  return { loading, status, result, error, run, cancel, reset };
}
