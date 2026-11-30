import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useSoundNotification } from "../hooks/useSoundNotification";

type OllamaStatus = "checking" | "online" | "offline";

type OllamaStatusUserProps = {
  modelRunning: {
    ollama: OllamaStatus;
    modelReady: boolean;
    requiredModel: string;
  };
  onRetry: () => void;
};

const APP_NAME = import.meta.env.VITE_APP_NAME;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

function Command({ children }: { children: ReactNode }) {
  return (
    <code
      lang="en"
      className="rounded bg-warn-btn-bg/15 px-1.5 py-0.5 font-mono text-warn-text"
    >
      {children}
    </code>
  );
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg bg-warn-btn-bg px-5 py-3 text-sm font-medium text-white transition hover:cursor-pointer hover:bg-warn-btn-bg-hover focus-visible:outline-white ${focusRing}`}
    >
      Verificar novamente
    </button>
  );
}

export function OllamaStatusUser({
  modelRunning,
  onRetry,
}: OllamaStatusUserProps) {
  const { ollama, modelReady, requiredModel } = modelRunning;

  const offlineTitleId = useId();
  const modelTitleId = useId();
  const regionRef = useRef<HTMLDivElement>(null);

  const { playSound } = useSoundNotification();
  const wasOfflineRef = useRef(false);
  const [justConnected, setJustConnected] = useState(false);

  useEffect(() => {
    if (ollama === "offline") {
      wasOfflineRef.current = true;
      setJustConnected(false);
      return;
    }

    if (ollama === "online" && wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setJustConnected(true);
      playSound("success");
    }
  }, [ollama, playSound]);

  const handleRetry = () => {
    onRetry();
    regionRef.current?.focus();
  };

  let content: ReactNode = null;

  if (ollama === "checking") {
    content = (
      <p className="mb-4 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-slate-300">
        Verificando se o Ollama está em execução...
      </p>
    );
  } else if (ollama === "offline") {
    content = (
      <section
        aria-labelledby={offlineTitleId}
        className="mb-4 flex flex-col gap-3 rounded-xl bg-warn p-4 text-sm text-warn-text"
      >
        <h2 id={offlineTitleId} className="text-2xl font-bold">
          O Ollama não está em execução
        </h2>

        <p className="leading-relaxed">
          Para analisar seus PDFs, o <strong>{APP_NAME}</strong> precisa do
          Ollama aberto no seu computador. Tudo roda offline: seus arquivos não
          saem da sua máquina.
        </p>

        <ol className="list-inside list-decimal space-y-1 leading-relaxed">
          <li>Abra o Ollama. Se ainda não o tiver, baixe pelo link abaixo.</li>
          <li>
            Na primeira vez, baixe o modelo. No terminal (Prompt de Comando, no
            Windows), execute <Command>ollama pull {requiredModel}</Command>.
          </li>
        </ol>

        <p className="leading-relaxed">
          <strong>Dica:</strong> o Ollama fecha quando o computador é desligado.
          Abra-o de novo sempre que for usar o {APP_NAME}.
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
          <RetryButton onClick={handleRetry} />
          <a
            href="https://ollama.com/download"
            target="_blank"
            rel="noopener noreferrer"
            className={`font-semibold underline hover:cursor-pointer hover:text-warn-btn-bg-hover ${focusRing}`}
          >
            Baixar o Ollama
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>
      </section>
    );
  } else if (!modelReady) {
    content = (
      <section
        aria-labelledby={modelTitleId}
        className="mb-4 flex flex-col gap-3 rounded-xl bg-checking p-4 text-sm text-warn-text"
      >
        <h2 id={modelTitleId} className="text-lg font-bold">
          Falta baixar o modelo <Command>{requiredModel}</Command>
        </h2>

        <p className="leading-relaxed">
          O Ollama está ativo, mas o modelo que o {APP_NAME} usa por padrão ainda não foi
          baixado. No terminal (Prompt de Comando, no Windows), execute:
        </p>

        <p>
          <Command>ollama pull {requiredModel}</Command>
        </p>

        <p className="leading-relaxed">
          O download pode demorar, dependendo da sua conexão.
        </p>

        <div>
          <RetryButton onClick={handleRetry} />
        </div>
      </section>
    );
  } else if (justConnected) {
    content = <p className="sr-only">Ollama conectado e pronto para uso.</p>;
  }

  return (
    <div
      ref={regionRef}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="outline-none"
    >
      {content}
    </div>
  );
}
