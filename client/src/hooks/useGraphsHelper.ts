import { useCallback, useEffect, useRef, useState } from "react";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import Sigma from "sigma";
import type {
  EdgeDisplayData,
  NodeDisplayData,
  PartialButFor,
} from "sigma/types";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";

const BASE_EDGE_COLOR = "rgba(192, 201, 214, 0.51)";
const CLUSTER_EDGE_COLOR = "rgba(203, 213, 225, 0.7)";
const DIMMED_EDGE_COLOR = "rgba(99, 113, 133, 0.69)";
const ACTIVE_EDGE_FALLBACK = "#38bdf8";
const DIMMED_NODE_COLOR = "#1e293b";

const MIN_NODE_SIZE = 4;
const MAX_NODE_SIZE = 14;

export const linkEndId = (end: unknown): string =>
  typeof end === "object" && end !== null
    ? (end as { id: string }).id
    : String(end);

const truncateLabel = (text: string, max = 24): string =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

interface UseSigmaGraphOptions {
  data: KnowledgeGraphData;
  selectedNodeId?: string | number | null;
  getNodeColor: (group: string) => string;
  onHover: (node: GraphNode | null) => void;
  onSelect: (node: GraphNode | null) => void;
}

export function useSigmaGraph({
  data,
  selectedNodeId = null,
  getNodeColor,
  onHover,
  onSelect,
}: UseSigmaGraphOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sigmaRef = useRef<Sigma | null>(null);
  const graphRef = useRef<Graph | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(
    selectedNodeId !== null ? String(selectedNodeId) : null,
  );
  const activeNeighborsRef = useRef<Set<string> | null>(null);

  const onHoverRef = useRef(onHover);
  const onSelectRef = useRef(onSelect);
  const getNodeColorRef = useRef(getNodeColor);
  onHoverRef.current = onHover;
  onSelectRef.current = onSelect;
  getNodeColorRef.current = getNodeColor;

  const recomputeFocusSet = useCallback(() => {
    const graph = graphRef.current;
    const focusId = hoveredIdRef.current ?? selectedIdRef.current;

    if (!graph || !focusId || !graph.hasNode(focusId)) {
      activeNeighborsRef.current = null;
      return;
    }

    const neighbors = new Set<string>([focusId]);
    graph.forEachNeighbor(focusId, (neighbor) => neighbors.add(neighbor));
    activeNeighborsRef.current = neighbors;
  }, []);

  useEffect(() => {
    selectedIdRef.current =
      selectedNodeId !== null && selectedNodeId !== undefined
        ? String(selectedNodeId)
        : null;
    recomputeFocusSet();
    sigmaRef.current?.refresh({ skipIndexation: true });
  }, [selectedNodeId, recomputeFocusSet]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.nodes.length === 0) return;

    if (sigmaRef.current) {
      sigmaRef.current.kill();
      sigmaRef.current = null;
    }

    const graph = new Graph({ multi: false });
    graphRef.current = graph;

    data.nodes.forEach((n, i) => {
      const id = String(n.id);
      if (graph.hasNode(id)) return;

      const angle = (i / Math.max(1, data.nodes.length)) * Math.PI * 2;
      graph.addNode(id, {
        x: Math.cos(angle) * 120,
        y: Math.sin(angle) * 120,
        size: MIN_NODE_SIZE,
        label: truncateLabel(n.name ?? ""),
        color: getNodeColorRef.current(n.group),
        group: n.group,
        raw: n,
      });
    });

    data.links.forEach((l, i) => {
      const s = linkEndId(l.source);
      const t = linkEndId(l.target);
      if (!graph.hasNode(s) || !graph.hasNode(t) || s === t) return;
      if (graph.hasEdge(s, t)) return;

      const rawWeight =
        "weight" in l && typeof l.weight === "number" ? l.weight : 1;

      graph.addEdgeWithKey(`e-${i}`, s, t, {
        size: Math.min(2.2, Math.max(0.7, rawWeight * 0.9)),
        color: BASE_EDGE_COLOR,
      });
    });

    let maxDegree = 1;
    graph.forEachNode((nodeId) => {
      const deg = graph.degree(nodeId);
      if (deg > maxDegree) maxDegree = deg;
    });

    graph.forEachNode((nodeId) => {
      const degree = graph.degree(nodeId);
      const ratio =
        maxDegree > 1 ? Math.sqrt(degree) / Math.sqrt(maxDegree) : 0;
      const scaledSize =
        MIN_NODE_SIZE + ratio * (MAX_NODE_SIZE - MIN_NODE_SIZE);

      graph.setNodeAttribute(nodeId, "size", scaledSize);
    });

    if (graph.order > 1) {
      const inferred = forceAtlas2.inferSettings(graph);
      forceAtlas2.assign(graph, {
        iterations: 180,
        settings: {
          ...inferred,
          gravity: Math.max(0.4, (inferred.gravity ?? 1) * 0.65),
          scalingRatio: (inferred.scalingRatio ?? 2) * 1.6,
          strongGravityMode: false,
          slowDown: 2,
        },
      });
    }

    recomputeFocusSet();

    const drawCenteredOutlinedLabel = (
      context: CanvasRenderingContext2D,
      nodeData: PartialButFor<
        NodeDisplayData,
        "x" | "y" | "size" | "label" | "color"
      >,
      isHighlighted: boolean,
    ) => {
      const label = nodeData.label ?? "";
      if (!label) return;

      const fontSize = isHighlighted ? 12 : 10.5;
      context.font = `${isHighlighted ? "700" : "500"} ${fontSize}px Inter, Segoe UI, system-ui, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "bottom";

      const labelX = nodeData.x;
      const labelY = nodeData.y - nodeData.size - 4;

      context.lineJoin = "round";
      context.miterLimit = 2;
      context.lineWidth = isHighlighted ? 4 : 3.5;
      context.strokeStyle = "rgba(9, 13, 22, 0.95)";
      context.strokeText(label, labelX, labelY);

      context.fillStyle = isHighlighted ? "#ffffff" : "#e2e8f0";
      context.fillText(label, labelX, labelY);

      context.textAlign = "start";
      context.textBaseline = "alphabetic";
    };

    const sigmaOptions = {
      labelDensity: 0.75,
      labelGridCellSize: 130,
      labelRenderedSizeThreshold: 6,
      defaultEdgeColor: BASE_EDGE_COLOR,
      minCameraRatio: 0.15,
      maxCameraRatio: 3,

      defaultDrawNodeLabel: (
        context: CanvasRenderingContext2D,
        nodeData: PartialButFor<
          NodeDisplayData,
          "x" | "y" | "size" | "label" | "color"
        >,
      ) => {
        drawCenteredOutlinedLabel(context, nodeData, false);
      },

      defaultDrawNodeHover: (
        context: CanvasRenderingContext2D,
        nodeData: PartialButFor<
          NodeDisplayData,
          "x" | "y" | "size" | "label" | "color"
        >,
      ) => {
        context.beginPath();
        context.arc(nodeData.x, nodeData.y, nodeData.size + 3, 0, Math.PI * 2);
        context.strokeStyle = "rgba(255, 255, 255, 0.85)";
        context.lineWidth = 1.5;
        context.stroke();

        drawCenteredOutlinedLabel(context, nodeData, true);
      },

      nodeReducer: (node: string, attrs: NodeDisplayData) => {
        const activeSet = activeNeighborsRef.current;
        const focusId = hoveredIdRef.current ?? selectedIdRef.current;
        const isPrimaryFocus = focusId === node;

        if (!activeSet) {
          return {
            ...attrs,
            zIndex: 1,
          };
        }

        const isActive = activeSet.has(node);
        return {
          ...attrs,
          color: isActive ? attrs.color : DIMMED_NODE_COLOR,
          size: isPrimaryFocus ? attrs.size * 1.25 : attrs.size,
          label: isActive ? attrs.label : "",
          forceLabel: isActive,
          highlighted: isPrimaryFocus,
          zIndex: isPrimaryFocus ? 3 : isActive ? 2 : 0,
        };
      },

      edgeReducer: (edge: string, attrs: EdgeDisplayData) => {
        const activeSet = activeNeighborsRef.current;
        const focusId = hoveredIdRef.current ?? selectedIdRef.current;

        if (!activeSet || !focusId) return attrs;

        const [s, t] = graph.extremities(edge);
        const isDirectEdge = s === focusId || t === focusId;
        const isClusterEdge = activeSet.has(s) && activeSet.has(t);

        if (isDirectEdge) {
          const focusColor =
            (graph.getNodeAttribute(focusId, "color") as string) ||
            ACTIVE_EDGE_FALLBACK;
          return {
            ...attrs,
            color: focusColor,
            size: Math.max(2, (attrs.size ?? 1) * 1.5),
            zIndex: 2,
          };
        }

        if (isClusterEdge) {
          return {
            ...attrs,
            color: CLUSTER_EDGE_COLOR,
            size: 1,
            zIndex: 1,
          };
        }

        return {
          ...attrs,
          color: DIMMED_EDGE_COLOR,
          size: 0.6,
          zIndex: 0,
        };
      },
    };

    const renderer = new Sigma(
      graph,
      container,
      sigmaOptions as ConstructorParameters<typeof Sigma>[2],
    );

    const syncResolution = () => {
      if (!container.isConnected) return;
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        renderer.resize();
        renderer.refresh({ skipIndexation: true });
      }
    };

    const rafId = requestAnimationFrame(syncResolution);
    const resizeObserver = new ResizeObserver(syncResolution);
    resizeObserver.observe(container);

    renderer.on("enterNode", ({ node }) => {
      renderer.getMouseCaptor().container.style.cursor = "pointer";
      hoveredIdRef.current = node;
      recomputeFocusSet();

      onHoverRef.current(graph.getNodeAttribute(node, "raw") as GraphNode);
      renderer.refresh({ skipIndexation: true });
    });

    renderer.on("leaveNode", () => {
      renderer.getMouseCaptor().container.style.cursor = "grab";
      hoveredIdRef.current = null;
      recomputeFocusSet();

      onHoverRef.current(null);
      renderer.refresh({ skipIndexation: true });
    });

    renderer.on("clickNode", ({ node }) => {
      selectedIdRef.current = node;
      recomputeFocusSet();
      onSelectRef.current(graph.getNodeAttribute(node, "raw") as GraphNode);
      renderer.refresh({ skipIndexation: true });
    });

    renderer.on("clickStage", () => {
      selectedIdRef.current = null;
      recomputeFocusSet();
      onSelectRef.current(null);
      renderer.refresh({ skipIndexation: true });
    });

    sigmaRef.current = renderer;

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.kill();
      sigmaRef.current = null;
      graphRef.current = null;
    };
  }, [data, recomputeFocusSet]);

  const zoomIn = useCallback(() => {
    sigmaRef.current?.getCamera().zoomIn({ duration: 200 });
  }, []);

  const zoomOut = useCallback(() => {
    sigmaRef.current?.getCamera().zoomOut({ duration: 200 });
  }, []);

  const resetCamera = useCallback(() => {
    sigmaRef.current?.getCamera().reset({ duration: 200 });
  }, []);

  const exportPng = useCallback(async () => {
    if (isExporting) return;

    const renderer = sigmaRef.current;
    const container = containerRef.current;
    if (!renderer || !container) return;

    setIsExporting(true);
    document.body.style.cursor = "wait";

    try {
      renderer.refresh();

      const canvases = container.querySelectorAll("canvas");
      if (canvases.length === 0) return;

      const width = canvases[0].width;
      const height = canvases[0].height;

      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;

      const ctx = out.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#434b5c";
      ctx.fillRect(0, 0, width, height);

      canvases.forEach((layer) => {
        ctx.drawImage(layer, 0, 0, width, height);
      });

      const fileName = `disco-grafo-${Date.now()}.png`;
      const blob = await new Promise<Blob | null>((resolve) =>
        out.toBlob(resolve, "image/png"),
      );
      if (!blob) return;

      if ("showSaveFilePicker" in window) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: fileName,
            types: [
              {
                description: "Imagem PNG",
                accept: { "image/png": [".png"] },
              },
            ],
          });

          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          return;
        } catch (err: any) {
          if (err.name === "AbortError") return;
          console.error("Erro ao salvar arquivo:", err);
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = fileName;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      document.body.style.cursor = "";
      setIsExporting(false);
    }
  }, [isExporting]);

  return {
    containerRef,
    sigmaRef,
    zoomIn,
    zoomOut,
    resetCamera,
    exportPng,
    isExporting
  };
}
