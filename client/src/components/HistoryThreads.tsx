import { useState } from "react";
import { RiDeleteBinFill, RiEditFill } from "react-icons/ri";
import { HiFolderAdd } from "react-icons/hi";
import {
  useThreadsContext,
  type ThreadSummary,
} from "../contexts/ThreadsContext";
import { useOllamaStatusContext } from "../contexts/OllamaRunningContext";
import { ModelSelector } from "./ModelSelector";

export function HistorySidebar() {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const { modelRunning, isOllamaReady, selectedModel, setSelectedModel } =
    useOllamaStatusContext();

  const {
    threads,
    activeThreadId,
    sidebarOpen,
    setSidebarOpen,
    handleCreateThread,
    handleSelectThread,
    handleRenameThread,
    handleDeleteThread,
  } = useThreadsContext();

  const startEditing = (thread: ThreadSummary) => {
    setEditingId(thread.id);
    setDraftTitle(thread.title || `Grupo #${thread.id}`);
  };

  const commitRename = async (thread: ThreadSummary) => {
    const trimmed = draftTitle.trim();
    setEditingId(null);

    if (!trimmed || trimmed === (thread.title ?? "")) return;
    await handleRenameThread(thread.id, trimmed);
  };

  return (
    <>
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-black/60 md:hidden"
        />
      )}
      <aside
        id="sidebar-history"
        aria-label="Histórico de grupos de análise"
        className={`
          absolute inset-y-0 left-0 z-30 flex w-64 max-w-md flex-col overflow-hidden border-r border-platinum/40 bg-vampire-black p-3
          transform transition-transform duration-200 ease-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:static md:w-56 md:max-w-none md:translate-x-0 md:shrink-0 lg:w-sm
        `}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="shrink-0 border-t border-slate-800/80 px-3 py-3"
        >
          <ModelSelector
            models={modelRunning.availableModels}
            value={selectedModel}
            onChange={setSelectedModel}
            disabled={!isOllamaReady}
          />
        </div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="truncate text-sm font-semibold uppercase tracking-wider text-slate-300">
            Grupos de Análise
          </h2>

          <button
            type="button"
            onClick={() => void handleCreateThread()}
            aria-label="Criar novo grupo de análise"
            title="Novo grupo"
            className="flex shrink-0 items-center justify-center rounded-lg text-sm font-bold text-cool-white transition hover:cursor-pointer hover:bg-slate-800"
          >
            <HiFolderAdd className="size-8" />
          </button>
        </div>

        <nav
          aria-label="Lista dos grupos de análise"
          className="flex w-full flex-col gap-2 overflow-y-auto"
        >
          {threads.length === 0 ? (
            <p className="wrap-break-word rounded-lg border border-dashed border-platinum/30 p-2 text-center text-xs text-slate-400">
              Nenhum grupo criado ainda. Clique em{" "}
              <HiFolderAdd
                aria-hidden="true"
                className="inline-block size-5 align-text-bottom text-cool-white"
              />{" "}
              ou analise um artigo para iniciar.
            </p>
          ) : (
            threads.map((thread) => {
              const isSelected = thread.id === activeThreadId;
              const isEditing = editingId === thread.id;

              return (
                <div
                  key={thread.id}
                  className={`group flex w-full items-center justify-between gap-1 rounded-lg px-2 py-2 transition ${
                    isSelected
                      ? "bg-interactive-idle text-vampire-black"
                      : "text-slate-100 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  {isEditing ? (
                    <input
                      type="text"
                      value={draftTitle}
                      autoFocus
                      maxLength={120}
                      aria-label="Novo nome do grupo"
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => void commitRename(thread)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void commitRename(thread);
                        } else if (e.key === "Escape") {
                          setEditingId(null);
                        }
                      }}
                      className="w-full min-w-0 rounded border border-platinum/50 bg-vampire-black px-2 py-1 text-sm font-bold text-cool-white outline-none focus:border-cool-white"
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => handleSelectThread(thread.id)}
                        onDoubleClick={() => startEditing(thread)}
                        className="flex min-w-0 flex-1 flex-col items-start text-left hover:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <span className="w-full truncate text-md font-bold">
                          {thread.title || `Grupo #${thread.id}`}
                        </span>
                        <span
                          className={`text-xs ${
                            isSelected ? "text-slate-800" : "text-cool-white"
                          }`}
                        >
                          {thread.paper_count}{" "}
                          {thread.paper_count === 1 ? "artigo" : "artigos"}
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition group-hover:opacity-100 group-focus-within:opacity-100 md:opacity-0">
                        <button
                          type="button"
                          aria-label={`Renomear ${thread.title || `Grupo #${thread.id}`}`}
                          title="Renomear grupo"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditing(thread);
                          }}
                          className={`rounded p-1.5 text-xs transition hover:cursor-pointer ${
                            isSelected
                              ? "text-slate-800 hover:bg-black/15"
                              : "text-slate-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <RiEditFill className="size-4" />
                        </button>

                        <button
                          type="button"
                          aria-label={`Excluir ${thread.title || `Grupo #${thread.id}`}`}
                          title="Excluir grupo"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteThread(thread.id);
                          }}
                          className={`rounded p-1.5 text-xs transition hover:cursor-pointer ${
                            isSelected
                              ? "text-error hover:bg-red-900/15"
                              : "text-slate-400 hover:bg-red-500/20 hover:text-red-300"
                          }`}
                        >
                          <RiDeleteBinFill className="size-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </aside>
    </>
  );
}
