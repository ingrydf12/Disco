import { useEffect, useRef, useState, type RefObject } from "react";
import type { ForceGraphMethods } from "react-force-graph-2d";
import type { GraphNode, KnowledgeGraphData } from "../types/NodeGraph.types";

const NODE_VAL = 4;
const NODE_REL_SIZE = 4;
const NODE_RADIUS_GRAPH = Math.sqrt(NODE_VAL) * NODE_REL_SIZE;
const HIT_MARGIN_PX = 6;

interface Params {
  containerRef: RefObject<HTMLDivElement | null>;
  fgRef: RefObject<ForceGraphMethods | undefined>;
  data: KnowledgeGraphData;
  enabled: boolean;
}

export function useGraphContext({
  containerRef,
  fgRef,
  data,
  enabled,
}: Params) {
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const fgRefMutable = useRef(fgRef);
  fgRefMutable.current = fgRef;

  useEffect(() => {
    if (!enabled) return;
    const container = containerRef.current;
    if (!container) return;

    let canvas: HTMLCanvasElement | null = null;
    let rafId: number | null = null;
    let cancelled = false;

    // Estado do drag
    let dragging: GraphNode | null = null;
    let dragStarted = false;
    let downX = 0;
    let downY = 0;

    const graphToScreen = (gx: number, gy: number) => {
      const fg = fgRefMutable.current.current as any;
      if (!fg) return null;
      if (typeof fg.graph2ScreenCoords === "function") {
        return fg.graph2ScreenCoords(gx, gy, 0);
      }
      if (typeof fg.screen2GraphCoords === "function") {
        const o = fg.screen2GraphCoords(0, 0);
        const u = fg.screen2GraphCoords(100, 0);
        const scale = 100 / (u.x - o.x || 1);
        return { x: (gx - o.x) * scale, y: (gy - o.y) * scale };
      }
      return null;
    };

    const screenToGraph = (
      sx: number,
      sy: number,
    ): { x: number; y: number } | null => {
      const fg = fgRefMutable.current.current as any;
      if (!fg) return null;
      if (typeof fg.screen2GraphCoords === "function") {
        return fg.screen2GraphCoords(sx, sy);
      }
      return null; // sem screen2GraphCoords, drag manual não funciona
    };

    const getHitRadiusPx = (): number => {
      const fg = fgRefMutable.current.current as any;
      const scale = typeof fg?.zoom === "function" ? fg.zoom() : 1;
      const safe = typeof scale === "number" && scale > 0 ? scale : 1;
      return NODE_RADIUS_GRAPH * safe + HIT_MARGIN_PX;
    };

    const findNodeAt = (clientX: number, clientY: number): GraphNode | null => {
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      let best: GraphNode | null = null;
      let bestDist = getHitRadiusPx();
      for (const raw of dataRef.current.nodes) {
        const n = raw as any;
        if (typeof n.x !== "number" || typeof n.y !== "number") continue;
        const screen = graphToScreen(n.x, n.y);
        if (!screen) continue;
        const d = Math.hypot(screen.x - mx, screen.y - my);
        if (d < bestDist) {
          bestDist = d;
          best = raw as GraphNode;
        }
      }
      return best;
    };

    // --- HOVER ---
    const onMove = (e: MouseEvent) => {
      // Se está arrastando, atualiza a posição do nó e ignora o hover
      if (dragging) {
        const g = screenToGraph(e.clientX, e.clientY);
        if (g) {
          (dragging as any).x = g.x;
          (dragging as any).y = g.y;
          (dragging as any).fx = g.x;
          (dragging as any).fy = g.y;
          // Repinta o canvas sem reaquecer a simulação inteira
          const fg = fgRefMutable.current.current as any;
          if (typeof fg?.refresh === "function") fg.refresh();
        }
        if (canvas && !dragStarted) {
          const moved = Math.hypot(e.clientX - downX, e.clientY - downY) > 4;
          if (moved) {
            dragStarted = true;
            canvas.style.cursor = "grabbing";
          }
        }
        return;
      }

      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const hit = findNodeAt(e.clientX, e.clientY);
        setHoveredNode(hit);
        if (canvas) canvas.style.cursor = hit ? "pointer" : "grab";
      });
    };

    // --- INÍCIO DO CLIQUE/DRAG ---
    const onDown = (e: MouseEvent) => {
      const hit = findNodeAt(e.clientX, e.clientY);
      if (hit) {
        dragging = hit;
        dragStarted = false;
        downX = e.clientX;
        downY = e.clientY;
        // Reaquece a simulação para o nó ficar fixo onde foi solto
        // (opcional: só se você quiser que ele "responda" imediatamente)
      }
    };

    // --- FIM DO CLIQUE/DRAG ---
    const onUp = (e: MouseEvent) => {
      const wasDragging = dragging;
      const didMove = dragStarted;

      if (wasDragging && didMove) {
        // Fixa o nó onde foi solto para não voltar pela simulação
        (wasDragging as any).fx = (wasDragging as any).x;
        (wasDragging as any).fy = (wasDragging as any).y;
        const fg = fgRefMutable.current.current as any;
        if (typeof fg?.refresh === "function") fg.refresh();
      }

      dragging = null;
      dragStarted = false;
      if (canvas) canvas.style.cursor = "grab";

      // Se NÃO houve arrasto, trata como clique de seleção
      if (!didMove) {
        const hit = findNodeAt(e.clientX, e.clientY);
        setSelectedNode(hit);
      }
    };

    const onLeave = () => {
      setHoveredNode(null);
      if (canvas) canvas.style.cursor = "grab";
      // Se o usuário saiu do canvas no meio do drag, fixa o nó
      if (dragging) {
        (dragging as any).fx = (dragging as any).x;
        (dragging as any).fy = (dragging as any).y;
        dragging = null;
        dragStarted = false;
      }
    };

    const attach = (c: HTMLCanvasElement) => {
      canvas = c;
      c.style.cursor = "grab";
      c.addEventListener("mousemove", onMove);
      c.addEventListener("mousedown", onDown);
      c.addEventListener("mouseup", onUp);
      c.addEventListener("mouseleave", onLeave);
      // Captura o mouseup fora do canvas também (para soltar o nó corretamente)
      window.addEventListener("mouseup", onUp);
    };

    const detach = () => {
      if (canvas) {
        canvas.removeEventListener("mousemove", onMove);
        canvas.removeEventListener("mousedown", onDown);
        canvas.removeEventListener("mouseup", onUp);
        canvas.removeEventListener("mouseleave", onLeave);
        canvas = null;
      }
      window.removeEventListener("mouseup", onUp);
    };

    const tryAttach = () => {
      if (cancelled) return;
      const existing = container.querySelector("canvas");
      if (existing && existing !== canvas) {
        detach();
        attach(existing);
      }
    };

    tryAttach();
    const observer = new MutationObserver(tryAttach);
    observer.observe(container, { childList: true, subtree: true });

    return () => {
      cancelled = true;
      observer.disconnect();
      detach();
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  useEffect(() => {
    if (selectedNode && !data.nodes.some((n) => n.id === selectedNode.id)) {
      setSelectedNode(null);
    }
  }, [data, selectedNode]);

  return { hoveredNode, selectedNode, setSelectedNode, setHoveredNode };
}
