export function OllamaStatusUser({
  modelRunning,
  onRetry,
}: {
  modelRunning: {
    ollama: "checking" | "online" | "offline";
    modelReady: boolean;
    requiredModel: string;
  };
  onRetry: () => void;
}) {
  if (modelRunning.ollama === "checking") {
    return (
      <div className="mb-4 rounded-xl size-full border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-slate-300">
        Integrando a interface gráfica com o motor...
      </div>
    );
  }

  if (modelRunning.ollama === "offline") {
    return (
      <div
        role="alert"
        className="mb-4 flex flex-col gap-2 rounded-xl bg-warn p-4 text-sm"
      >
        <div className="font-bold text-2xl text-warn-text">
          Ollama não foi detectado em segundo plano
        </div>
        <p className="text-sm leading-relaxed text-warn-text">
          No momento, o <strong>{import.meta.env.VITE_APP_NAME}</strong> faz o processamento dos seus
          PDFs de forma completamente <strong>offline</strong> usando o{" "}
          <strong>Ollama</strong> para <strong>uso de IA Local</strong>. Para
          analisar artigos:
        </p>
        <ol className="list-inside list-decimal space-y-1 text-sm text-warn-text">
          <li>
            Instale ou abra o <strong>Ollama</strong> no seu sistema (ou rode{" "}
            <code className="rounded bg-amber-500/60 px-1.5 py-0.5 font-mono">
              ollama serve
            </code>
            ) no terminal ou cmd do seu sistema.
          </li>
          <li>
            Garanta que o modelo de uso padrão dessa versão do {import.meta.env.VITE_APP_NAME} esteja baixado:{" "}
            <code className="rounded bg-amber-500/60 px-1.5 py-0.5 font-mono">
              ollama pull {modelRunning.requiredModel}
            </code>
          </li>
          <li>Verifique se o Ollama está aberto na bandeja do seu sistema.</li>
        </ol>
        <div className="mt-1 flex items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-warn-btn-bg text-white px-5 py-3 text-sm font-medium transition hover:bg-warn-btn-bg-hover hover:cursor-pointer"
          >
            Verificar novamente
          </button>
          <a
            href="https://ollama.com/download"
            target="_blank"
            rel="noreferrer"
            className="text-sm text-warn-btn-bg font-semibold underline hover:text-warn-btn-bg-hover hover:cursor-pointer"
          >
            Baixar Ollama online
          </a>
        </div>
      </div>
    );
  }

  if (!modelRunning.modelReady) {
    return (
      <div
        role="alert"
        className="mb-4 size-full rounded-xl bg-checking  p-4 text-xs text-warn-text"
      >
        <p className="font-bold text-lg text-warn-text">
          Ollama ativo, mas o modelo{" "}
          <code className="font-mono">{modelRunning.requiredModel}</code> não
          foi encontrado.
        </p>
        <p className="mt-1 text-sm">
          Execute no terminal ou cmd do seu sistema:{" "}
          <code className="rounded bg-warn-btn-bg/20 px-1.5 py-0.5 font-mono">
            ollama pull {modelRunning.requiredModel}
          </code>
        </p>
      </div>
    );
  }

  return null;
}
