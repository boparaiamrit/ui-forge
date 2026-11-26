import * as React from 'react';
import {
  computeFlowEdges,
  FLOW_NODE_H,
  FLOW_NODE_W,
  type FlowEdgeSpec,
  type FlowNodeKind,
  type FlowNodeSpec,
} from '@ui-forge/contracts';
import { Badge, type BadgeTone } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface FlowCanvasProps {
  nodes: readonly FlowNodeSpec[];
  edges: readonly FlowEdgeSpec[];
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
  onNodeMove?: (nodeId: string, x: number, y: number) => void;
  onResetLayout?: () => void;
}

const KIND_TONE: Record<FlowNodeKind, BadgeTone> = {
  trigger: 'primary',
  condition: 'warn',
  action: 'good',
  delay: 'neutral',
};

const KIND_ICON: Record<FlowNodeKind, string> = {
  trigger: 'play',
  condition: 'git-branch',
  action: 'shield-check',
  delay: 'clock',
};

export function FlowCanvas({
  nodes,
  edges,
  selectedNodeId = null,
  onSelectNode,
  onNodeMove,
  onResetLayout,
}: FlowCanvasProps) {
  const [drag, setDrag] = React.useState<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const computedEdges = React.useMemo(() => computeFlowEdges(nodes, edges), [nodes, edges]);

  const canvasW = Math.max(760, ...nodes.map((n) => n.x + FLOW_NODE_W + 48));
  const canvasH = Math.max(300, ...nodes.map((n) => n.y + FLOW_NODE_H + 48));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Drag nodes to rearrange the simulation playbook DAG. Click a node to inspect.</span>
        {onResetLayout ? (
          <Button size="sm" hierarchy="tertiary" onClick={onResetLayout}>
            <Icon name="rotate-ccw" size={13} />
            Reset Layout
          </Button>
        ) : null}
      </div>

      <div
        data-flow-canvas="true"
        onPointerMove={(e) => {
          if (!drag || !onNodeMove) return;
          const nextX = Math.max(12, Math.round(drag.origX + (e.clientX - drag.startX)));
          const nextY = Math.max(12, Math.round(drag.origY + (e.clientY - drag.startY)));
          onNodeMove(drag.id, nextX, nextY);
        }}
        onPointerUp={() => setDrag(null)}
        onPointerLeave={() => setDrag(null)}
        className="relative overflow-x-auto rounded-lg border border-border bg-surface-muted/30"
        style={{
          backgroundImage: 'radial-gradient(circle, color-mix(in srgb, currentColor 14%, transparent) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <div className="relative" style={{ width: `${canvasW}px`, height: `${canvasH}px` }}>
          <svg
            data-flow-svg="true"
            width={canvasW}
            height={canvasH}
            className="pointer-events-none absolute inset-0"
          >
            <defs>
              <marker id="hf-flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hf-primary, #1d4ed8)" />
              </marker>
            </defs>
            {computedEdges.map((edge) => (
              <g key={edge.id}>
                <path
                  d={edge.path}
                  fill="none"
                  stroke="var(--hf-primary, #1d4ed8)"
                  strokeWidth={2}
                  strokeOpacity={0.75}
                  markerEnd="url(#hf-flow-arrow)"
                />
                {edge.label ? (
                  <g>
                    <rect
                      x={edge.labelX - edge.label.length * 3.4 - 6}
                      y={edge.labelY - 10}
                      width={edge.label.length * 6.8 + 12}
                      height={16}
                      rx={4}
                      fill="var(--hf-surface, #ffffff)"
                      stroke="var(--hf-border, #e2e8f0)"
                      strokeWidth={1}
                    />
                    <text
                      x={edge.labelX}
                      y={edge.labelY + 1}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={600}
                      fill="currentColor"
                      opacity={0.85}
                    >
                      {edge.label}
                    </text>
                  </g>
                ) : null}
              </g>
            ))}
          </svg>

          {nodes.map((node) => {
            const selected = selectedNodeId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                data-flow-node-id={node.id}
                onPointerDown={(e) => {
                  onSelectNode?.(node.id);
                  setDrag({ id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y });
                }}
                onClick={() => onSelectNode?.(node.id)}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${FLOW_NODE_W}px`,
                  height: `${FLOW_NODE_H}px`,
                }}
                className={`absolute flex flex-col justify-between rounded-lg border bg-surface p-2.5 text-start shadow-sm transition-shadow cursor-grab active:cursor-grabbing ${selected ? 'border-primary ring-2 ring-ring/30' : 'border-border hover:border-primary/60'}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
                    <Icon name={KIND_ICON[node.kind]} size={13} className="text-primary" />
                    {node.label}
                  </span>
                  <Badge tone={KIND_TONE[node.kind]}>{node.kind}</Badge>
                </div>
                <span className="truncate text-[11px] text-muted-foreground">
                  {node.subtitle ? node.subtitle : node.badge ? node.badge : `Node ${node.id}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
