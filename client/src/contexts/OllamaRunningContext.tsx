import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "../services/api";

export interface OllamaStatusState {
  ollama: "checking" | "online" | "offline";
  modelReady: boolean;
  requiredModel: string;
  activeModel: string | null;
  errorDetail: string | null;
}

interface OllamaStatusContextValue {
  modelRunning: OllamaStatusState;
  isOllamaReady: boolean;
  recheck: () => Promise<void>;
}

const OllamaStatusContext = createContext<OllamaStatusContextValue | null>(
  null,
);

export function OllamaStatusProvider({
  children,
  defaultModel = "qwen2.5:7b",
}: {
  children: ReactNode;
  defaultModel?: string;
}) {
  const [modelRunning, setStatus] = useState<OllamaStatusState>({
    ollama: "checking",
    modelReady: false,
    requiredModel: defaultModel,
    activeModel: null,
    errorDetail: null,
  });

  const checkStatus = useCallback(async (silent = false) => {
    if (!silent) {
      setStatus((prev) => ({ ...prev, ollama: "checking", errorDetail: null }));
    }

    let lastError = "Erro desconhecido";
    const maxAttempts = silent ? 1 : 10;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await apiFetch("/health");
        const data = (await res.json()) as {
          ollama?: "online" | "offline";
          model_ready?: boolean;
          required_model?: string;
          active_model?: string | null;
        };

        setStatus({
          ollama: data.ollama ?? "offline",
          modelReady: Boolean(data.model_ready),
          requiredModel: data.required_model ?? defaultModel,
          activeModel: data.active_model ?? null,
          errorDetail: null,
        });
        return;
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (!silent) {
          console.error(
            `[OllamaStatus] Tentativa ${attempt + 1}/${maxAttempts} falhou:`,
            lastError,
          );
        }

        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    }

    setStatus({
      ollama: "offline",
      modelReady: false,
      requiredModel: defaultModel,
      activeModel: null,
      errorDetail: lastError,
    });
  }, [defaultModel]);

  useEffect(() => {
    void checkStatus(false);
  }, [checkStatus]);

  useEffect(() => {
    const needsPolling =
      modelRunning.ollama === "offline" ||
      (modelRunning.ollama === "online" && !modelRunning.modelReady);

    if (!needsPolling) return;

    const timer = setInterval(() => {
      void checkStatus(true);
    }, 2000);

    return () => clearInterval(timer);
  }, [modelRunning.ollama, modelRunning.modelReady, checkStatus]);

  const value = useMemo<OllamaStatusContextValue>(
    () => ({
      modelRunning,
      isOllamaReady:
        modelRunning.ollama === "online" && modelRunning.modelReady,
      recheck: () => checkStatus(false),
    }),
    [modelRunning, checkStatus],
  );

  return (
    <OllamaStatusContext.Provider value={value}>
      {children}
    </OllamaStatusContext.Provider>
  );
}

export function useOllamaStatusContext(): OllamaStatusContextValue {
  const ctx = useContext(OllamaStatusContext);
  if (!ctx) {
    throw new Error(
      "useOllamaStatusContext deve ser usado dentro de <OllamaStatusProvider>",
    );
  }
  return ctx;
}