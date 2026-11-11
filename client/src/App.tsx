import { useState } from "react";
import KnowledgeGraph from "./components/KnowledgeGraph";
import { RobotIcon } from "./assets/robot-solid";
import { InteractiveChat } from "./screens/InteractiveChat";

export default function App() {
  const [activeTab, setActiveTab] = useState("");

  const tabs = [
    { id: "upload", label: "Analisar Artigos" },
    { id: "graph", label: "Visualizar Grafos" },
  ];

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-mood-green">
      <header className="shrink-0 border-b border-borders bg-container-bg px-6 py-4 flex justify-between items-center">
        <RobotIcon size={40} color="#fafafa" />
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="w-64 shrink-0 bg-container-bg border-r border-borders p-4 overflow-y-auto">
          <div className="flex flex-col gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium text-left transition ${
                  activeTab === tab.id
                    ? "bg-interactive-idle text-white"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </aside>

        <main className="flex flex-col grow min-h-0 items-center overflow-y-auto p-6">
            {activeTab === "upload" ? <InteractiveChat /> : <KnowledgeGraph />}
        </main>
      </div>
    </div>
  );
}
