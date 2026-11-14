import { useCallback, useEffect, useMemo, useState } from "react";
import { SigmaContainer, useLoadGraph } from "@react-sigma/core";
import "@react-sigma/core/lib/react-sigma.min.css";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import { AiFillCloseSquare } from "react-icons/ai";
import { fetchKnowledgeGraph } from "../services/graphs";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";
import { GraphInteraction } from "../hooks/useGraphsHelper";

const NODE_COLORS: Record<string, string> = {
  paper: "#8b5cf6",
  dataset: "#3b82f6",
  methodology: "#10b981",
  reference: "#f59e0b",
};
const DEFAULT_COLOR = "#ba1f55";
const FILTER_TYPES = ["paper", "dataset", "methodology", "reference"] as const;

const NODE_SIZE = 2;
const LINK_COLOR = "#94a3b8";

interface LoadGraphProps {
  data: KnowledgeGraphData;
}

const linkEndId = (end: unknown): string =>
  typeof end === "object" && end !== null
    ? (end as { id: string }).id
    : String(end);

function LoadGraph({ data }: LoadGraphProps) {
  const loadGraph = useLoadGraph();

  useEffect(() => {
    const graph = buildGraph(data);
    loadGraph(graph);

    forceAtlas2.assign(graph, {
      iterations: 150,
      settings: forceAtlas2.inferSettings(graph),
    });
  }, [data, loadGraph]);

  return null;
}

function buildGraph(data: KnowledgeGraphData): Graph {
  const graph = new Graph({ multi: false });

  data.nodes.forEach((n, i) => {
    const angle = (i / Math.max(1, data.nodes.length)) * Math.PI * 2;
    graph.addNode(n.id, {
      x: Math.cos(angle) * 100,
      y: Math.sin(angle) * 100,
      size: NODE_SIZE,
      label: n.name ?? "",
      color: NODE_COLORS[n.group] ?? DEFAULT_COLOR,
      group: n.group,
      raw: n,
    });
  });

  data.links.forEach((l, i) => {
    const s = linkEndId(l.source);
    const t = linkEndId(l.target);
    if (!graph.hasNode(s) || !graph.hasNode(t)) return;
    if (graph.hasEdge(s, t)) return;
    graph.addEdgeWithKey(`e-${i}`, s, t, {
      size: 0.8,
      color: LINK_COLOR,
    });
  });

  return graph;
}

export default function KnowledgeGraph() {
  const [graphData, setGraphData] = useState<KnowledgeGraphData>({
    nodes: [],
    links: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<Set<string>>(
    new Set(FILTER_TYPES),
  );

  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    fetchKnowledgeGraph()
      .then((data) => {
        setGraphData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Falha ao carregar o grafo.");
        setLoading(false);
      });
  }, []);

  /* filtered dataset (used by LoadGraph — rebuilds the graph on filter change) */
  const filteredData = useMemo<KnowledgeGraphData>(() => {
    const nodes = graphData.nodes.filter((n) => activeFilters.has(n.group));
    const ids = new Set(nodes.map((n) => n.id));
    const links = graphData.links.filter(
      (l) => ids.has(linkEndId(l.source)) && ids.has(linkEndId(l.target)),
    );
    return { nodes, links };
  }, [graphData, activeFilters]);

  /* neighbours of the selected node (for the details panel) */
  const selectedNeighbors = useMemo<GraphNode[]>(() => {
    if (!selectedNode) return [];
    const ids = new Set<string>();
    filteredData.links.forEach((l) => {
      const s = linkEndId(l.source);
      const t = linkEndId(l.target);
      if (s === selectedNode.id) ids.add(t);
      if (t === selectedNode.id) ids.add(s);
    });
    return filteredData.nodes.filter((n) => ids.has(n.id));
  }, [selectedNode, filteredData]);

  /* drop selection when the node is filtered out */
  useEffect(() => {
    if (!selectedNode) return;
    if (!filteredData.nodes.some((n) => n.id === selectedNode.id)) {
      setSelectedNode(null);
    }
  }, [filteredData, selectedNode]);

  /* stable callbacks for the inner interaction component */
  const handleHover = useCallback(
    (n: GraphNode | null) => setHoveredNode(n),
    [],
  );
  const handleSelect = useCallback(
    (n: GraphNode | null) => setSelectedNode(n),
    [],
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-125 text-slate-400">
        Carregando conexões da literatura...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border bg-error text-carbon-black rounded-xl text-center">
        Erro ao carregar o grafo: {error}
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-125 border border-slate-800 rounded-xl bg-slate-950 text-slate-400 p-6 text-center">
        <p className="text-lg font-medium text-slate-300">
          Nenhum artigo processado ainda.
        </p>
        <p className="text-sm mt-1">
          Faça o upload de PDFs na aba de análise para construir o grafo
          automaticamente.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full h-full rounded-xl overflow-hidden relative">
      <div className="absolute inset-0">
        <SigmaContainer
          settings={{
            autoRescale: "once",
            enableNodeDrag: true,
            itemSizesReference: "positions",
            renderEdgeLabels: false,
          }}
        >
          <LoadGraph data={filteredData} />
          <GraphInteraction onHover={handleHover} onSelect={handleSelect} />
        </SigmaContainer>
      </div>

      {hoveredNode && !selectedNode && (
        <div className="absolute bottom-4 left-4 bg-chinese-black rounded-lg p-3 text-xs text-slate-200 shadow-xl pointer-events-none max-w-xs">
          <div className="font-semibold text-white mb-1">
            {hoveredNode.name}
          </div>
          <div className="uppercase tracking-wider text-xs text-slate-400">
            <strong>Tipo:</strong> {hoveredNode.group}
          </div>
          <div className="font-mono text-xs text-slate-500 mt-1 truncate">
            ID: {hoveredNode.id}
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 flex flex-col gap-3 z-10">
        <div className="bg-chinese-black/60 p-3 rounded-lg text-sm space-y-1.5 pointer-events-none">
          <div className="font-semibold text-slate-300 mb-1">Legenda</div>
          {[
            ["bg-violet-500", "Artigo Analisado"],
            ["bg-blue-500", "Dataset / Base"],
            ["bg-emerald-500", "Metodologia"],
            ["bg-amber-500", "Referência Base"],
          ].map(([cls, label]) => (
            <div key={label} className="flex items-center gap-2 text-slate-300">
              <span className={`w-3 h-3 rounded-full ${cls} inline-block`} />
              {label}
            </div>
          ))}
        </div>

        <div className="bg-chinese-black/60 p-3 rounded-md text-sm space-y-1.5">
          <div className="font-semibold text-cool-white mb-1">Filtrar</div>
          {FILTER_TYPES.map((type) => (
            <label
              key={type}
              className="flex items-center gap-2 text-cool-white cursor-pointer capitalize"
            >
              <input
                type="checkbox"
                checked={activeFilters.has(type)}
                onChange={(e) =>
                  setActiveFilters((prev) => {
                    const next = new Set(prev);
                    if (e.target.checked) next.add(type);
                    else next.delete(type);
                    return next;
                  })
                }
                className="accent-interactive-idle"
              />
              {type}
            </label>
          ))}
        </div>
      </div>

      {selectedNode && (
        <div className="absolute right-4 top-4 z-10 w-fit max-h-[calc(100%-2rem)] bg-mood-green p-6 flex flex-col gap-3 shadow-xl animate-in slide-in-from-right duration-200 overflow-y-auto rounded-xl">
          <div className="flex justify-between items-center">
            <span className="text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-bone/50 text-bone font-bold">
              {selectedNode.group}
            </span>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-slate-400 hover:text-white text-sm p-1 rounded hover:bg-slate-800 transition"
              aria-label="Fechar"
            >
              <AiFillCloseSquare className="size-7" />
            </button>
          </div>

          <h3 className="text-base font-bold text-slate-100 leading-snug">
            {selectedNode.name}
          </h3>
          <p className="text-xs text-slate-400 font-mono">
            ID: {selectedNode.id}
          </p>

          <div className="mt-2">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Conexões ({selectedNeighbors.length})
            </h4>
            {selectedNeighbors.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                Sem conexões visíveis com os filtros atuais.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {selectedNeighbors.map((n) => (
                  <li
                    key={n.id}
                    onClick={() => setSelectedNode(n)}
                    className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer hover:text-white hover:bg-slate-800 px-2 py-1 rounded transition-colors"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: NODE_COLORS[n.group] ?? DEFAULT_COLOR,
                      }}
                    />
                    <span className="truncate">{n.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
