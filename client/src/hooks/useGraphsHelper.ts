import { useSigma } from "@react-sigma/core";
import type { GraphNode } from "../types/NodeGraph.types";
import { useEffect, useMemo, useState } from "react";

const DIM_NODE_ALPHA = 0.12;
const DIM_EDGE_ALPHA = 0.08;
const ACTIVE_EDGE_ALPHA = 0.9;
const ACTIVE_EDGE_SIZE = 2.2;
const DIM_EDGE_SIZE = 0.6;

interface GraphInteractionProps {
  onHover: (node: GraphNode | null) => void;
  onSelect: (node: GraphNode | null) => void;
}

export function GraphInteraction({ onHover, onSelect }: GraphInteractionProps) {
  const sigma = useSigma();
  const graph = sigma.getGraph();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  /* neighbour set of the hovered node (includes the node itself) */
  const hoveredNeighbors = useMemo(() => {
    if (!hoveredId || !graph.hasNode(hoveredId)) return null;
    const set = new Set<string>([hoveredId]);
    graph.forEachNeighbor(hoveredId, (n) => set.add(n));
    return set;
  }, [hoveredId, graph]);

  /* reducers — recompute whenever hover changes */
  useEffect(() => {
    sigma.setSetting("nodeReducer", (node, attrs) => {
      if (!hoveredNeighbors) return attrs;
      const active = hoveredNeighbors.has(node);
      return {
        ...attrs,
        alpha: active ? 1 : DIM_NODE_ALPHA,
        highlighted: active,
      };
    });

    sigma.setSetting("edgeReducer", (edge, attrs) => {
      if (!hoveredNeighbors) return attrs;
      const [s, t] = graph.extremities(edge);
      const active = hoveredNeighbors.has(s) && hoveredNeighbors.has(t);
      return {
        ...attrs,
        alpha: active ? ACTIVE_EDGE_ALPHA : DIM_EDGE_ALPHA,
        size: active ? ACTIVE_EDGE_SIZE : DIM_EDGE_SIZE,
      };
    });

    sigma.refresh();
  }, [hoveredNeighbors, sigma, graph]);

  /* hover events */
  useEffect(() => {
    const enter = ({ node }: { node: string }) => {
      setHoveredId(node);
      onHover(graph.getNodeAttribute(node, "raw") as GraphNode);
    };
    const leave = () => {
      setHoveredId(null);
      onHover(null);
    };

    sigma.on("enterNode", enter);
    sigma.on("leaveNode", leave);
    return () => {
      sigma.off("enterNode", enter);
      sigma.off("leaveNode", leave);
    };
  }, [sigma, graph, onHover]);

  useEffect(() => {
    const el = sigma.getContainer();
    const set = (c: string) => () => {
      el.style.cursor = c;
    };

    const onEnterNode = set("pointer");
    const onLeaveNode = set("grab");
    const onDownNode = set("grabbing");
    const onUpNode = set("grab");

    sigma.on("enterNode", onEnterNode);
    sigma.on("leaveNode", onLeaveNode);
    sigma.on("downNode", onDownNode);
    sigma.on("upNode", onUpNode);

    return () => {
      sigma.off("enterNode", onEnterNode);
      sigma.off("leaveNode", onLeaveNode);
      sigma.off("downNode", onDownNode);
      sigma.off("upNode", onUpNode);
      el.style.cursor = "";
    };
  }, [sigma]);

  /* click events */
  useEffect(() => {
    const click = ({ node }: { node: string }) => {
      onSelect(graph.getNodeAttribute(node, "raw") as GraphNode);
    };
    sigma.on("clickNode", click);
    return () => sigma.off("clickNode", click);
  }, [sigma, graph, onSelect]);

  return null;
}
