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

const STORAGE_MODEL_KEY = "disco:selected_model:v1";

function readCachedModel(): string {
  try {
    return localStorage.getItem(STORAGE_MODEL_KEY) || "";
  } catch {
    return "";
  }
}

export interface OllamaStatusState {
  ollama: "checking" | "online" | "offline";
  modelReady: boolean;
  requiredModel: string;
  activeModel: string | null;
  availableModels: string[];
  errorDetail: string | null;
}

interface OllamaStatusContextValue {
  modelRunning: OllamaStatusState;
  isOllamaReady: boolean;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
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
  const [selectedModel, setSelectedModelState] = useState<string>(() =>
    readCachedModel(),
  );

  const [modelRunning, setStatus] = useState<OllamaStatusState>({
    ollama: "checking",
    modelReady: false,
    requiredModel: defaultModel,
    activeModel: null,
    availableModels: [],
    errorDetail: null,
  });

  const setSelectedModel = useCallback((model: string) => {
    setSelectedModelState(model);
    try {
      if (model) {
        localStorage.setItem(STORAGE_MODEL_KEY, model);
      } else {
        localStorage.removeItem(STORAGE_MODEL_KEY);
      }
    } catch {
      // ignora erro de quota no localStorage
    }
  }, []);

  const checkStatus = useCallback(
    async (silent = false) => {
      if (!silent) {
        setStatus((prev) => ({
          ...prev,
          ollama: "checking",
          errorDetail: null,
        }));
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
            available_models?: string[];
          };

          const models = Array.isArray(data.available_models)
            ? data.available_models
            : [];
          const resolvedRequired = data.required_model ?? defaultModel;

          setStatus({
            ollama: data.ollama ?? "offline",
            modelReady: Boolean(data.model_ready),
            requiredModel: resolvedRequired,
            activeModel: data.active_model ?? null,
            availableModels: models,
            errorDetail: null,
          });

          setSelectedModelState((prev) => {
            if (prev && models.includes(prev)) return prev;
            const fallback =
              (data.active_model && models.includes(data.active_model)
                ? data.active_model
                : null) ??
              (models.includes(resolvedRequired)
                ? resolvedRequired
                : (models[0] ?? ""));

            try {
              if (fallback) {
                localStorage.setItem(STORAGE_MODEL_KEY, fallback);
              }
            } catch {
              // ignora erro de storage
            }
            return fallback;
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

      setStatus((prev) => ({
        ollama: "offline",
        modelReady: false,
        requiredModel: defaultModel,
        activeModel: null,
        availableModels: prev.availableModels,
        errorDetail: lastError,
      }));
    },
    [defaultModel],
  );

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
      selectedModel,
      setSelectedModel,
      recheck: () => checkStatus(false),
    }),
    [modelRunning, selectedModel, setSelectedModel, checkStatus],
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