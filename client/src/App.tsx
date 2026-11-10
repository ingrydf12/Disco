import { useState } from 'react';
import Uploader from './components/Uploader';
/* import KnowledgeGraph from './components/KnowledgeGraph';
 */
export default function App() {
  const [activeTab, setActiveTab] = useState<'upload' | 'graph'>('upload');

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
          Nekolabs
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'upload' ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Analisar Artigos
          </button>
          <button
            onClick={() => setActiveTab('graph')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'graph' ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Visualizar Grafos
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {activeTab === 'upload' ? <Uploader /> : <></>}
      </main>
    </div>
  );
}