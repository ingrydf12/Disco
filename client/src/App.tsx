import { useCallback, useState } from "react";
import KnowledgeGraph from "./components/KnowledgeGraph";
import { DiscoIcon } from "./assets/disco-icon";
import { InteractiveChat } from "./screens/InteractiveChat";
import { IoMenu } from "react-icons/io5";
import type { ReviewType } from "./types/LiteratureReviewType.types";
import { HistorySidebar } from "./components/HistoryThreads";
import { useThreadsContext } from "./contexts/ThreadsContext";

const tabs = [
  { id: "upload", label: "Analisar artigos" },
  { id: "graph", label: "Visualizar conexões" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export interface ThreadSummary {
  id: number;
  title: string | null;
  review_type: ReviewType;
  paper_count: number;
  updated_at: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("upload");
  const [graphVersion, setGraphVersion] = useState(0);

  const {
    activeThreadId,
    sidebarOpen,
    setSidebarOpen,
    loadThreads,
    ensureThread,
  } = useThreadsContext();

  const handleAnalysisComplete = useCallback(() => {
    void loadThreads();
    setGraphVersion((v) => v + 1);
  }, [loadThreads]);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-dark-green">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-platinum/40 bg-vampire-black px-3 py-3 z-10 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label={sidebarOpen ? "Fechar histórico" : "Abrir histórico"}
            aria-expanded={sidebarOpen}
            aria-controls="sidebar-history"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden shrink-0 p-2 rounded-lg bg-slate-900 text-slate-300 hover:text-white transition"
          >
            <IoMenu className="size-5" />
          </button>

          <div className="flex items-center gap-2">
            <DiscoIcon size={36} />
            <span className="hidden font-display text-2xl uppercase font-bold tracking-wide sm:inline bg-linear-to-b from-white to-platinum bg-clip-text text-transparent">
              {import.meta.env.VITE_APP_NAME}
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Modos de visualização"
          aria-orientation="horizontal"
          className="flex min-w-0 flex-row gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition hover:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4 sm:text-sm ${
                activeTab === tab.id
                  ? "bg-interactive-idle text-black"
                  : "bg-slate-900 text-slate-300 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 w-full">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Fechar histórico"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 z-20 bg-black/60 md:hidden"
          />
        )}

        <HistorySidebar />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-vampire-black">
          <section
            role="tabpanel"
            id="panel-upload"
            aria-labelledby="tab-upload"
            hidden={activeTab !== "upload"}
            className={
              activeTab === "upload"
                ? "flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-4 sm:p-6"
                : "hidden"
            }
          >
            <div className="relative z-10 flex w-full flex-col items-center">
              <InteractiveChat
                threadId={activeThreadId}
                refreshKey={graphVersion}
                onEnsureThread={ensureThread}
                onAnalysisComplete={handleAnalysisComplete}
              />
            </div>
          </section>

          <section
            role="tabpanel"
            id="panel-graph"
            aria-labelledby="tab-graph"
            hidden={activeTab !== "graph"}
            className={
              activeTab === "graph"
                ? "flex min-h-0 flex-1 flex-col overflow-hidden"
                : "hidden"
            }
          >
            {activeTab === "graph" && (
              <KnowledgeGraph
                threadId={activeThreadId}
                refreshKey={graphVersion}
              />
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
