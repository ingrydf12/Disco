import { useEffect, useState, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { fetchKnowledgeGraph } from '../services/graphs';
import type { GraphNode, KnowledgeGraphData } from '../interfaces/NodeGraph.types';

export default function KnowledgeGraph() {
  const [graphData, setGraphData] = useState<KnowledgeGraphData>({ nodes: [], links: [] });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const fgRef = useRef<any>(null);

  useEffect(() => {
    fetchKnowledgeGraph()
      .then((data) => {
        setGraphData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Falha ao carregar o grafo de conhecimento.');
        setLoading(false);
      });
  }, []);

  // Cores dinâmicas baseadas no grupo do nó
  const getNodeColor = (node: any) => {
    switch (node.group) {
      case 'paper': return '#8b5cf6';      // Violeta (Artigo principal)
      case 'dataset': return '#3b82f6';    // Azul (Bancos de dados)
      case 'methodology': return '#10b981';// Verde (Metodologias/Algoritmos)
      case 'reference': return '#f59e0b';  // Laranja (Trabalhos anteriores)
      default: return '#64748b';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-125 text-slate-400">
        Carregando conexões da literatura...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border border-red-500/30 bg-red-500/10 text-red-400 rounded-xl text-center">
        Erro ao carregar o grafo: {error}
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-125 border border-slate-800 rounded-xl bg-slate-950 text-slate-400 p-6 text-center">
        <p className="text-lg font-medium text-slate-300">Nenhum artigo processado ainda.</p>
        <p className="text-sm mt-1">Faça o upload de PDFs na aba de análise para construir o grafo automaticamente.</p>
      </div>
    );
  }

  return (
    <div className="flex size-full border border-slate-800 rounded-xl overflow-hidden relative">
      {/* Canvas Principal do Grafo */}
      <div className="flex-1 relative cursor-grab active:cursor-grabbing">
        <ForceGraph2D
          ref={fgRef}
          graphData={graphData}
          nodeLabel={(node: any) => `${node.group.toUpperCase()}: ${node.name}`}
          nodeColor={getNodeColor}
          nodeVal={10}
          linkColor={() => '#334155'}
          linkWidth={1.5}
          backgroundColor="#020617"
          onNodeClick={(node: any) => setSelectedNode(node)}
        />

        {/* Legenda Flutuante */}
        <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur border border-slate-800 p-3 rounded-lg text-xs space-y-1.5 pointer-events-none">
          <div className="font-semibold text-slate-300 mb-1">Legenda do Grafo</div>
          <div className="flex items-center gap-2  text-slate-300"><span className="w-3 h-3 rounded-full bg-violet-500 inline-block"></span> Artigo Analisado</div>
          <div className="flex items-center gap-2  text-slate-300"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span> Dataset / Base</div>
          <div className="flex items-center gap-2  text-slate-300" ><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> Metodologia</div>
          <div className="flex items-center gap-2  text-slate-300" ><span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span> Referência Base</div>
        </div>
      </div>

      {/* Painel Lateral de Detalhes (Aparece ao clicar em um nó) */}
      {selectedNode && (
        <div className="w-80 bg-slate-900 border-l border-slate-800 p-6 flex flex-col justify-between shadow-xl animate-in slide-in-from-right duration-200">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs uppercase tracking-wider px-2.5 py-1 rounded-md bg-violet-500/20 text-violet-300 font-bold border border-violet-500/30">
                {selectedNode.group}
              </span>
              <button 
                onClick={() => setSelectedNode(null)}
                className="text-slate-400 hover:text-white text-sm p-1 rounded hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>
            <h3 className="text-base font-bold text-slate-100 mb-2 leading-snug">{selectedNode.name}</h3>
            <p className="text-xs text-slate-400 font-mono">ID interno: {selectedNode.id}</p>
          </div>
          
          <div className="pt-4 border-t border-slate-800 text-xs text-slate-500">
            Dica: Você pode arrastar os nós pela tela para reorganizar o layout da rede de pesquisas.
          </div>
        </div>
      )}
    </div>
  );
}