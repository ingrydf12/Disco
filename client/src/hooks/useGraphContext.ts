import { useCallback, useEffect, useRef, useState } from "react";
import type {
  NodeObject,
} from "react-force-graph-2d";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";

const NODE_VAL = 4;
const NODE_REL_SIZE = 4;
const NODE_RADIUS_GRAPH = Math.sqrt(NODE_VAL) * NODE_REL_SIZE;

const DIM_OPACITY = 0.15;
const HIGHLIGHT_LINK_WIDTH = 2.5;
const NORMAL_LINK_WIDTH = 0.8;

interface Params {
  data: KnowledgeGraphData;
}

export function useGraphContext({ data }: Params) {
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const hoveredRef = useRef<GraphNode | null>(null);
  const dataRef = useRef(data);

  useEffect(() => {
    hoveredRef.current = hoveredNode;
  }, [hoveredNode]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (selectedNode && !data.nodes.some((n) => n.id === selectedNode.id)) {
      setSelectedNode(null);
    }
  }, [data, selectedNode]);

  const handleNodeHover = useCallback((node: NodeObject | null) => {
    setHoveredNode((node as GraphNode) || null);
  }, []);

  const handleNodeClick = useCallback((node: NodeObject, event: MouseEvent) => {
    if (event.shiftKey) {
      const n = node as GraphNode & { fx?: number; fy?: number };
      if (n.fx != null && n.fy != null) {
        n.fx = undefined;
        n.fy = undefined;
      } else {
        n.fx = n.x;
        n.fy = n.y;
      }
      return;
    }

    setSelectedNode((prev) =>
      prev?.id === (node as GraphNode).id ? null : (node as GraphNode),
    );
  }, []);

  const handleNodeDragEnd = useCallback((node: NodeObject) => {
    const n = node as GraphNode & { fx?: number; fy?: number };
    n.fx = undefined;
    n.fy = undefined;
  }, []);

  const handleBackgroundClick = useCallback(() => {
    setSelectedNode(null);
  }, []);
  const getVisualState = useCallback(
    (
      id: string | number | object,
      isLink = false,
    ): "highlight" | "dim" | "normal" => {
      const hovered = hoveredRef.current;
      if (!hovered) return "normal";

      const hoveredId = hovered.id;
      if (!isLink && id === hoveredId) return "highlight";

      if (isLink) {
        const link = id as any;
        const sourceId =
          typeof link.source === "object" ? link.source.id : link.source;
        const targetId =
          typeof link.target === "object" ? link.target.id : link.target;
        return sourceId === hoveredId || targetId === hoveredId
          ? "highlight"
          : "dim";
      }

      const hasLink = dataRef.current.links.some((l: any) => {
        const s = typeof l.source === "object" ? l.source.id : l.source;
        const t = typeof l.target === "object" ? l.target.id : l.target;
        return (s === hoveredId && t === id) || (t === hoveredId && s === id);
      });
      return hasLink ? "highlight" : "dim";
    },
    [],
  );

  return {
    hoveredNode,
    selectedNode,
    setSelectedNode,
    handleNodeHover,
    handleNodeClick,
    handleNodeDragEnd,
    handleBackgroundClick,
    getVisualState,
    DIM_OPACITY,
    HIGHLIGHT_LINK_WIDTH,
    NORMAL_LINK_WIDTH,
    NODE_RADIUS_GRAPH,
  };
}
