/**
 * L0 — Zero-Dependency Workflow / Automation Graph Engine
 *
 * Computes node positions and SVG cubic-bezier edge paths with arrowheads —
 * eliminates @xyflow/react and @vue-flow/core completely.
 */

export type FlowNodeKind = 'trigger' | 'condition' | 'action' | 'delay';

export interface FlowNodeSpec {
  id: string;
  label: string;
  kind: FlowNodeKind;
  subtitle?: string;
  badge?: string;
  x: number;
  y: number;
}

export interface FlowEdgeSpec {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface ComputedFlowEdge {
  id: string;
  path: string;
  label?: string;
  labelX: number;
  labelY: number;
  endX: number;
  endY: number;
}

export const FLOW_NODE_W = 224;
export const FLOW_NODE_H = 74;

export function computeFlowEdges(
  nodes: readonly FlowNodeSpec[],
  edges: readonly FlowEdgeSpec[],
): ComputedFlowEdge[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out: ComputedFlowEdge[] = [];

  for (const edge of edges) {
    const src = byId.get(edge.from);
    const dst = byId.get(edge.to);
    if (!src || !dst) continue;

    const x1 = src.x + FLOW_NODE_W;
    const y1 = src.y + FLOW_NODE_H / 2;
    const x2 = dst.x;
    const y2 = dst.y + FLOW_NODE_H / 2;
    const dx = Math.max(48, Math.abs(x2 - x1) * 0.5);

    const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
    out.push({
      id: edge.id,
      path,
      label: edge.label,
      labelX: Math.round((x1 + x2) / 2),
      labelY: Math.round((y1 + y2) / 2) - 8,
      endX: x2,
      endY: y2,
    });
  }
  return out;
}
