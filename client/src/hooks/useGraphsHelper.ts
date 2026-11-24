import { useCallback, useEffect, useRef } from "react";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import Sigma from "sigma";
import type {
  EdgeDisplayData,
  NodeDisplayData,
  PartialButFor,
} from "sigma/types";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";

const LINK_COLOR = "#64748b";
const MIN_NODE_SIZE = 2;
const MAX_NODE_SIZE = 12;

export const linkEndId = (end: unknown): string =>
  typeof end === "object" && end !== null
    ? (end as { id: string }).id
    : String(end);

const truncateLabel = (text: string, max = 26): string =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

interface UseSigmaGraphOptions {
  data: KnowledgeGraphData;
  getNodeColor: (group: string) => string;
  onHover: (node: GraphNode | null) => void;
  onSelect: (node: GraphNode | null) => void;
}

export function useSigmaGraph({
  data,
  getNodeColor,
  onHover,
  onSelect,
}: UseSigmaGraphOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sigmaRef = useRef<Sigma | null>(null);
  const hoveredNeighborsRef = useRef<Set<string> | null>(null);

  const onHoverRef = useRef(onHover);
  const onSelectRef = useRef(onSelect);
  const getNodeColorRef = useRef(getNodeColor);
  onHoverRef.current = onHover;
  onSelectRef.current = onSelect;
  getNodeColorRef.current = getNodeColor;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.nodes.length === 0) return;

    if (sigmaRef.current) {
      sigmaRef.current.kill();
      sigmaRef.current = null;
    }

    hoveredNeighborsRef.current = null;

    // GEMINI review: Constrói o grafo Graphology + layout ForceAtlas2
    const graph = new Graph({ multi: false });

    data.nodes.forEach((n, i) => {
      const id = String(n.id);
      if (graph.hasNode(id)) return;

      const angle = (i / Math.max(1, data.nodes.length)) * Math.PI * 2;
      graph.addNode(id, {
        x: Math.cos(angle) * 100,
        y: Math.sin(angle) * 100,
        size: MIN_NODE_SIZE,
        label: truncateLabel(n.name ?? ""),
        labelColor: "#f1f5f9",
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

      graph.addEdgeWithKey(`e-${i}`, s, t, {
        size: 1.3,
        color: LINK_COLOR,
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
      forceAtlas2.assign(graph, {
        iterations: 150,
        settings: forceAtlas2.inferSettings(graph),
      });
    }

    const sigmaOptions = {
      labelDensity: 0.45,
      labelGridCellSize: 180,
      labelRenderedSizeThreshold: 11,
      defaultEdgeColor: LINK_COLOR,
      minCameraRatio: 0.15,
      maxCameraRatio: 3,

      defaultDrawNodeLabel: (
        context: CanvasRenderingContext2D,
        data: PartialButFor<
          NodeDisplayData,
          "x" | "y" | "size" | "label" | "color"
        >,
      ) => {
        const label = data.label ?? "";
        if (!label) return;

        context.font = "500 11px Inter, Segoe UI, system-ui, sans-serif";
        context.fillStyle = "#f1f5f9";
        context.fillText(label, data.x + data.size + 4, data.y + 3.5);
      },

      defaultDrawNodeHover: (
        context: CanvasRenderingContext2D,
        data: PartialButFor<
          NodeDisplayData,
          "x" | "y" | "size" | "label" | "color"
        >,
      ) => {
        const label = data.label ?? "";
        if (!label) return;

        const size = 11;
        context.font = `600 ${size}px Inter, Segoe UI, system-ui, sans-serif`;
        const textWidth = context.measureText(label).width;
        const boxX = data.x + data.size + 6;
        const boxY = data.y - size / 2 - 4;
        const boxW = textWidth + 12;
        const boxH = size + 8;

        context.fillStyle = "rgba(15, 23, 42, 0.95)";
        context.beginPath();
        context.roundRect(boxX, boxY, boxW, boxH, 6);
        context.fill();

        context.strokeStyle = "rgba(148, 163, 184, 0.4)";
        context.lineWidth = 1;
        context.stroke();

        context.fillStyle = "#f8fafc";
        context.fillText(label, boxX + 6, data.y + size / 3);
      },

      nodeReducer: (node: string, attrs: NodeDisplayData) => {
        const activeSet = hoveredNeighborsRef.current;
        if (!activeSet) return attrs;
        const isActive = activeSet.has(node);
        return {
          ...attrs,
          color: isActive ? attrs.color : "#334155",
          label: isActive ? attrs.label : "",
          forceLabel: isActive,
          zIndex: isActive ? 1 : 0,
        };
      },

      edgeReducer: (edge: string, attrs: EdgeDisplayData) => {
        const activeSet = hoveredNeighborsRef.current;
        if (!activeSet) return attrs;
        const [s, t] = graph.extremities(edge);
        const isActive = activeSet.has(s) && activeSet.has(t);
        return {
          ...attrs,
          hidden: !isActive,
          color: isActive ? "#cbd5e1" : attrs.color,
          size: isActive ? 2 : 0.6,
        };
      },
    };

    const renderer = new Sigma(
      graph,
      container,
      sigmaOptions as ConstructorParameters<typeof Sigma>[2],
    );

    // GEMINI review: Sincroniza resolução HiDPI após a montagem e em redimensionamentos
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
      container.style.cursor = "pointer";
      const neighbors = new Set<string>([node]);
      graph.forEachNeighbor(node, (n) => neighbors.add(n));
      hoveredNeighborsRef.current = neighbors;

      onHoverRef.current(graph.getNodeAttribute(node, "raw") as GraphNode);
      renderer.refresh({ skipIndexation: true });
    });

    renderer.on("leaveNode", () => {
      container.style.cursor = "grab";
      hoveredNeighborsRef.current = null;
      onHoverRef.current(null);
      renderer.refresh({ skipIndexation: true });
    });

    renderer.on("clickNode", ({ node }) => {
      onSelectRef.current(graph.getNodeAttribute(node, "raw") as GraphNode);
    });

    renderer.on("clickStage", () => {
      onSelectRef.current(null);
    });

    sigmaRef.current = renderer;

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.kill();
      sigmaRef.current = null;
    };
  }, [data]);

  const zoomIn = useCallback(() => {
    sigmaRef.current?.getCamera().zoomIn({ duration: 200 });
  }, []);

  const zoomOut = useCallback(() => {
    sigmaRef.current?.getCamera().zoomOut({ duration: 200 });
  }, []);

  const resetCamera = useCallback(() => {
    sigmaRef.current?.getCamera().reset({ duration: 200 });
  }, []);

  const exportPng = useCallback(() => {
    const renderer = sigmaRef.current;
    const container = containerRef.current;
    if (!renderer || !container) return;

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

    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, width, height);

    canvases.forEach((layer) => {
      ctx.drawImage(layer, 0, 0, width, height);
    });

    const link = document.createElement("a");
    link.download = `nekolabs-grafo-${Date.now()}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  }, []);

  return {
    containerRef,
    sigmaRef,
    zoomIn,
    zoomOut,
    resetCamera,
    exportPng,
  };
}
