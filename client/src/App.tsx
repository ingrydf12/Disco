import { useState } from "react";
import KnowledgeGraph from "./components/KnowledgeGraph";
import { RobotIcon } from "./assets/robot-solid";
import { InteractiveChat } from "./screens/InteractiveChat";
import { IoMenu } from "react-icons/io5";
import { AiFillCloseSquare } from "react-icons/ai";

const tabs = [
  { id: "upload", label: "Analisar Artigos" },
  { id: "graph", label: "Visualizar Grafos" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(tabs[0].id);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex flex-col h-full min-h-0 w-full overflow-hidden bg-vampire-black">
      <header className="shrink-0 border-b border-platinum/40 bg-vampire-black px-3 sm:px-6 py-3 sm:py-4 flex justify-between items-center gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            aria-label={sidebarOpen ? "Fechar histórico" : "Abrir histórico"}
            aria-expanded={sidebarOpen}
            aria-controls="sidebar-history"
            onClick={() => setSidebarOpen((v) => !v)}
            className="md:hidden shrink-0 p-2 rounded-lg bg-slate-900 text-slate-300 hover:text-white transition"
          >
            <IoMenu />
          </button>

          <RobotIcon size={32} color="#fafafa" />
        </div>

        <div
          role="tablist"
          aria-orientation="horizontal"
          className="flex flex-row gap-2 overflow-x-auto min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
              className={`shrink-0 px-3 sm:px-4 py-2 rounded-lg hover:cursor-pointer text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                activeTab === tab.id
                  ? "bg-interactive-idle text-black"
                  : "bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-1 size-full relative">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Fechar histórico"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden absolute inset-0 z-20 bg-black/50"
          />
        )}

        <aside
          id="sidebar-history"
          role="tablist"
          aria-orientation="vertical"
          className={`
            z-30 bg-vampire-black border-platinum/40 p-4 overflow-y-auto
            absolute inset-y-0 left-0 w-64 border-r
            transform transition-transform duration-200 ease-out
            ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
            md:static md:translate-x-0 md:shrink-0
          `}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-cool-white font-bold">Histórico</h2>
            <button
              type="button"
              aria-label="Fechar histórico"
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <AiFillCloseSquare className="size-7" />
            </button>
          </div>
        </aside>

        <main
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className={`flex flex-col h-full min-h-0 w-full flex-1 overflow-hidden ${
            activeTab === "upload" ? "overflow-y-auto" : "overflow-hidden"
          }`}
        >
          <div
            className={`flex h-full min-h-0 w-full max-w-full flex-col overflow-hidden overscroll-none ${
              activeTab === "upload" ? "items-center" : ""
            }`}
          >
            {activeTab === "upload" ? <InteractiveChat /> : <KnowledgeGraph />}
          </div>
        </main>
      </div>
    </div>
  );
}
