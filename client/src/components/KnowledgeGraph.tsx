import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import ForceGraph2D, {
  type ForceGraphMethods,
  type NodeObject,
} from "react-force-graph-2d";
import { fetchKnowledgeGraph } from "../services/graphs";
import { useGraphContext } from "../hooks/useGraphContext";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";
import { AiFillCloseSquare } from "react-icons/ai";

const NODE_COLORS: Record<string, string> = {
  paper: "#8b5cf6",
  dataset: "#3b82f6",
  methodology: "#10b981",
  reference: "#f59e0b",
};
const DEFAULT_COLOR = "#ba1f55";
const DIM_COLOR = "#334155";
const FILTER_TYPES = ["paper", "dataset", "methodology", "reference"] as const;
const NODE_VAL = 4;
const NODE_REL_SIZE = 4;

const linkEndId = (end: unknown): string =>
  typeof end === "object" && end !== null
    ? (end as { id: string }).id
    : String(end);

export default function KnowledgeGraph() {
  const [graphData, setGraphData] = useState<KnowledgeGraphData>({
    nodes: [],
    links: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [activeFilters, setActiveFilters] = useState<Set<string>>(
    new Set(FILTER_TYPES),
  );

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

  useEffect(() => {
    const fg = fgRef.current;
    if (!fg || graphData.nodes.length === 0) return;

    fg.d3Force("charge")?.strength(-120);
    fg.d3Force("link")?.distance(35);

    const center = (fg as any).d3Force?.("center");
    if (center) center.strength?.(0.08);

    const link = (fg as any).d3Force?.("link");
    if (link) link.strength?.(0.7);

    fg.d3ReheatSimulation();
  }, [graphData]);

  const filteredData = useMemo(() => {
    const nodes = graphData.nodes.filter((n) => activeFilters.has(n.group));
    const ids = new Set(nodes.map((n) => n.id));
    const links = graphData.links.filter(
      (l) => ids.has(linkEndId(l.source)) && ids.has(linkEndId(l.target)),
    );
    return { nodes, links };
  }, [graphData, activeFilters]);

  const { hoveredNode, selectedNode, setSelectedNode } = useGraphContext({
    containerRef,
    fgRef,
    data: filteredData,
    enabled: !loading && graphData.nodes.length > 0,
  });

  const hoveredNeighbors = useMemo(() => {
    if (!hoveredNode) return null;
    const ids = new Set<string>([hoveredNode.id]);
    filteredData.links.forEach((l) => {
      const s = linkEndId(l.source);
      const t = linkEndId(l.target);
      if (s === hoveredNode.id) ids.add(t);
      if (t === hoveredNode.id) ids.add(s);
    });
    return ids;
  }, [hoveredNode, filteredData]);

  const selectedNeighbors = useMemo(() => {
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

  const getNodeColor = useCallback(
    (node: NodeObject) => {
      const n = node as unknown as GraphNode;
      if (selectedNode?.id === n.id) return "#f43f5e";
      if (hoveredNeighbors && !hoveredNeighbors.has(n.id)) return DIM_COLOR;
      return NODE_COLORS[n.group] ?? DEFAULT_COLOR;
    },
    [selectedNode, hoveredNeighbors],
  );

  const drawLabel = useCallback(
    (node: NodeObject, ctx: CanvasRenderingContext2D, globalScale: number) => {
      if (typeof node.x !== "number" || typeof node.y !== "number") return;
      const n = node as unknown as GraphNode;
      const isSelected = selectedNode?.id === n.id;
      const isHovered = hoveredNode?.id === n.id;
      if (!isSelected && !isHovered && globalScale < 0.8) return;
      const fontSize = 10 / globalScale;
      ctx.font = `600 ${fontSize}px "Inter", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const label =
        n.name && n.name.length > 26
          ? n.name.slice(0, 24) + "…"
          : (n.name ?? "");
      if (!label) return;
      const y = node.y + 12 / globalScale;
      ctx.strokeStyle = "#020617";
      ctx.lineWidth = 3 / globalScale;
      ctx.strokeText(label, node.x, y);
      ctx.fillStyle = isSelected ? "#fecdd3" : "#e2e8f0";
      ctx.fillText(label, node.x, y);
    },
    [selectedNode, hoveredNode],
  );

  if (loading)
    return (
      <div className="flex justify-center items-center h-fit text-slate-400">
        Carregando conexões da literatura...
      </div>
    );
  if (error)
    return (
      <div className="p-4 border bg-error text-carbon-black h-fit rounded-xl text-center">
        <strong>Erro ao carregar o grafo:</strong> {error}
      </div>
    );

  if (graphData.nodes.length === 0)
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

  return (
    <div className="flex w-full h-full rounded-xl overflow-hidden relative">
      <div
        ref={containerRef}
        className="flex-1 relative cursor-grab active:cursor-grabbing"
      >
        <ForceGraph2D
          ref={fgRef}
          graphData={filteredData}
          nodeColor={getNodeColor}
          nodeVal={NODE_VAL}
          nodeRelSize={NODE_REL_SIZE}
          nodeCanvasObject={drawLabel}
          nodeCanvasObjectMode={() => "after"}
          linkColor={() => "#334155"}
          linkWidth={1.5}
          backgroundColor="#1A202C08"
          onNodeDragEnd={(node) => {
            node.fx = node.x;
            node.fy = node.y;
          }}
          cooldownTicks={120}
          d3AlphaDecay={0.025}
          d3VelocityDecay={0.35}
          cooldownTime={3000}
          warmupTicks={50}
        />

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
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-3 h-3 rounded-full bg-violet-500 inline-block" />
              Artigo Analisado
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
              Dataset / Base
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              Metodologia
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              Referência Base
            </div>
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
      </div>

      {selectedNode && (
        <div className="absolute right-4 gap-3 z-10 w-fit bg-mood-green p-6 flex flex-col justify-between shadow-xl animate-in slide-in-from-right duration-200 overflow-y-auto rounded-xl">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-bone/50 text-bone font-bold">
                {selectedNode.group}
              </span>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-slate-400 hover:text-white text-sm p-1 rounded hover:bg-slate-800 transition"
              >
                <AiFillCloseSquare className="size-7" />
              </button>
            </div>
            <h3 className="text-base font-bold text-slate-100 mb-2 leading-snug">
              {selectedNode.name}
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              ID: {selectedNode.id}
            </p>

            <div className="mt-6">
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
                          backgroundColor:
                            NODE_COLORS[n.group] ?? DEFAULT_COLOR,
                        }}
                      />
                      <span className="truncate">{n.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
