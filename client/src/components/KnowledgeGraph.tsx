import { useCallback, useEffect, useMemo, useState } from "react";
import { AiFillCloseSquare } from "react-icons/ai";
import {
  IoAdd,
  IoContractOutline,
  IoDownloadOutline,
  IoRemove,
} from "react-icons/io5";
import { fetchKnowledgeGraph } from "../services/graphs";
import { linkEndId, useSigmaGraph } from "../hooks/useGraphsHelper";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";

const NODE_META: Record<
  string,
  { label: string; color: string; dotClass: string }
> = {
  paper: {
    label: "Artigo Analisado",
    color: "#8b5cf6",
    dotClass: "bg-violet-500",
  },
  dataset: {
    label: "Dataset / Base",
    color: "#3b82f6",
    dotClass: "bg-blue-500",
  },
  methodology: {
    label: "Metodologia",
    color: "#10b981",
    dotClass: "bg-emerald-500",
  },
  reference: {
    label: "Referências",
    color: "#f59e0b",
    dotClass: "bg-amber-500",
  },
  foundational_work: {
    label: "Trabalho Base / Referência",
    color: "#f59e0b",
    dotClass: "bg-amber-500",
  },
  concept: {
    label: "Conceito / Palavra-chave",
    color: "#ec4899",
    dotClass: "bg-pink-500",
  },
  author: {
    label: "Autor",
    color: "#06b6d4",
    dotClass: "bg-cyan-500",
  },
};

const DEFAULT_META = {
  label: "Entidade",
  color: "#ba1f55",
  dotClass: "bg-rose-600",
};

const FILTER_TYPES = [
  "paper",
  "dataset",
  "methodology",
  "reference",
  "foundational_work",
  "concept",
  "author",
] as const;

export interface KnowledgeGraphProps {
  threadId?: number;
  refreshKey?: number;
}

export default function KnowledgeGraph({
  threadId,
  refreshKey = 0,
}: KnowledgeGraphProps) {
  const [graphData, setGraphData] = useState<KnowledgeGraphData>({
    nodes: [],
    links: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<Set<string>>(
    () => new Set(FILTER_TYPES),
  );

  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchKnowledgeGraph({ threadId, signal: controller.signal })
      .then((data) => {
        setGraphData(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Falha ao carregar o grafo.",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [threadId, refreshKey]);

  const filteredData = useMemo<KnowledgeGraphData>(() => {
    const nodes = graphData.nodes.filter((n) => activeFilters.has(n.group));
    const ids = new Set(nodes.map((n) => String(n.id)));
    const links = graphData.links.filter(
      (l) => ids.has(linkEndId(l.source)) && ids.has(linkEndId(l.target)),
    );
    return { nodes, links };
  }, [graphData, activeFilters]);

  const getNodeColor = useCallback(
    (group: string) => (NODE_META[group] ?? DEFAULT_META).color,
    [],
  );

  const { containerRef, zoomIn, zoomOut, resetCamera, exportPng, isExporting } =
    useSigmaGraph({
      data: filteredData,
      selectedNodeId: selectedNode?.id ?? null,
      getNodeColor,
      onHover: setHoveredNode,
      onSelect: setSelectedNode,
    });

  const visibleFilterTypes = useMemo(() => {
    const presentGroups = new Set(graphData.nodes.map((n) => n.group));
    return FILTER_TYPES.filter(
      (type) =>
        type !== "foundational_work" || presentGroups.has("foundational_work"),
    );
  }, [graphData.nodes]);

  const selectedNeighbors = useMemo<GraphNode[]>(() => {
    if (!selectedNode) return [];
    const selectedId = String(selectedNode.id);
    const ids = new Set<string>();

    filteredData.links.forEach((l) => {
      const s = linkEndId(l.source);
      const t = linkEndId(l.target);
      if (s === selectedId) ids.add(t);
      if (t === selectedId) ids.add(s);
    });

    return filteredData.nodes.filter((n) => ids.has(String(n.id)));
  }, [selectedNode, filteredData]);

  useEffect(() => {
    if (!selectedNode) return;
    if (
      !filteredData.nodes.some((n) => String(n.id) === String(selectedNode.id))
    ) {
      setSelectedNode(null);
    }
  }, [filteredData, selectedNode]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex h-full min-h-96 items-center justify-center text-slate-400"
      >
        Carregando conexões da literatura...
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="m-4 rounded-xl border bg-error p-4 text-center text-carbon-black"
      >
        Erro ao carregar o grafo: {error}
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className="m-4 flex h-full min-h-96 flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-950 p-6 text-center text-slate-400">
        <p className="text-lg font-medium text-slate-300">
          Nenhum artigo processado neste grupo ainda.
        </p>
        <p className="mt-1 text-sm">
          Faça o upload de PDFs na aba <strong>Analisar Artigos</strong> para
          construir o grafo automaticamente.
        </p>
      </div>
    );
  }

  const selectedMeta = selectedNode
    ? (NODE_META[selectedNode.group] ?? DEFAULT_META)
    : DEFAULT_META;

  return (
    <div
      style={{ transform: "none" }}
      className="relative flex h-full min-h-115 w-full flex-1 overflow-hidden"
    >
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full cursor-grab"
      />

      <TooltipProvider>
        <div
          role="group"
          aria-label="Controles de zoom do grafo"
          className="absolute left-1/2 -translate-x-1/2 bottom-4 z-10 flex flex-row gap-1.5 rounded-xl border border-slate-800/80 bg-chinese-black/90 p-1.5 shadow-lg"
        >
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={zoomIn}
                  aria-label="Aproximar zoom"
                  className="flex items-center justify-center rounded-lg text-slate-200 transition hover:cursor-pointer hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none"
                >
                  <IoAdd className="size-8" />
                </button>
              }
            ></TooltipTrigger>
            <TooltipContent side="left" sideOffset={8}>
              <p>Aproximar zoom</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={zoomOut}
                  aria-label="Afastar zoom"
                  className="flex items-center justify-center rounded-lg text-slate-200 transition hover:cursor-pointer hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none"
                >
                  <IoRemove className="size-8" />
                </button>
              }
            ></TooltipTrigger>
            <TooltipContent side="left" sideOffset={8}>
              <p>Afastar zoom</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={resetCamera}
                  aria-label="Centralizar grafo"
                  className="flex items-center justify-center rounded-lg text-slate-200 transition hover:cursor-pointer hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none"
                >
                  <IoContractOutline className="size-8" />
                </button>
              }
            ></TooltipTrigger>
            <TooltipContent side="left" sideOffset={8}>
              <p>Centralizar grafo</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={exportPng}
                  disabled={isExporting}
                  aria-busy={isExporting}
                  aria-label="Exportar grafo como imagem PNG"
                  className={`flex items-center justify-center rounded-lg text-slate-200 transition focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none ${
                    isExporting
                      ? "cursor-wait opacity-70"
                      : "hover:cursor-pointer hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <IoDownloadOutline
                    className={`size-8 ${isExporting ? "animate-pulse" : ""}`}
                  />
                </button>
              }
            ></TooltipTrigger>
            <TooltipContent side="left" sideOffset={8}>
              <p>{isExporting ? "Exportando..." : "Exportar PNG"}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>

      {hoveredNode && !selectedNode && (
        <div className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-xs rounded-lg border border-slate-700/80 bg-chinese-black/95 p-3 text-xs text-slate-200 shadow-xl">
          <div className="mb-1 font-semibold text-white">
            {hoveredNode.name}
          </div>
          <div className="text-xs tracking-wider text-slate-400 uppercase">
            <strong>Tipo:</strong>{" "}
            {(NODE_META[hoveredNode.group] ?? DEFAULT_META).label}
          </div>
        </div>
      )}

      <aside
        aria-label="Filtros e legenda do grafo"
        className="absolute top-4 left-4 z-10 rounded-xl border border-slate-800/80 bg-chinese-black/90 p-3 text-sm"
      >
        <div className="mb-2 font-semibold text-cool-white">Camadas</div>
        <div className="space-y-1.5">
          {visibleFilterTypes.map((type) => {
            const meta = NODE_META[type] ?? DEFAULT_META;
            return (
              <label
                key={type}
                className="flex cursor-pointer items-center gap-2 text-xs text-cool-white sm:text-sm"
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
                  className="size-4 accent-interactive-idle"
                />
                <span>{meta.label}</span>
                <span
                  className={`inline-block size-3 shrink-0 rounded-full ${meta.dotClass}`}
                />
              </label>
            );
          })}
        </div>
      </aside>

      {selectedNode && (
        <aside
          aria-label="Detalhes do nó selecionado"
          className="absolute top-4 right-4 z-20 flex max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] flex-col gap-3 overflow-y-auto rounded-lg border border-slate-800 bg-chinese-black/95 p-5 shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-active-user/50 px-3 py-1 text-sm font-bold tracking-wider text-white uppercase">
              {selectedMeta.label}
            </span>
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              className="flex items-center justify-center rounded-lg text-slate-300 transition hover:cursor-pointer hover:bg-slate-800 hover:text-white"
              aria-label="Fechar painel de detalhes"
            >
              <AiFillCloseSquare className="size-6" />
            </button>
          </div>

          <h3 className="text-base leading-snug font-bold text-slate-100">
            {selectedNode.name || "Sem título"}
          </h3>

          <div>
            <h4 className="mb-1.5 text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Conexões ({selectedNeighbors.length})
            </h4>
            {selectedNeighbors.length === 0 ? (
              <p className="text-xs italic text-slate-400">
                Sem conexões visíveis com os filtros selecionados.
              </p>
            ) : (
              <ul className="space-y-1">
                {selectedNeighbors.map((n) => {
                  const neighborMeta = NODE_META[n.group] ?? DEFAULT_META;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedNode(n)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-200 transition-colors hover:bg-slate-800 hover:cursor-pointer hover:text-white"
                      >
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: neighborMeta.color }}
                        />
                        <span className="truncate">
                          <strong className="text-slate-400">
                            {neighborMeta.label}:
                          </strong>{" "}
                          {n.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
