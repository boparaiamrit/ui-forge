import * as React from 'react';
import type { FlowNodeSpec, WidgetSpec } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { FlowCanvas } from '../l3-compounds/FlowCanvas';

export type FlowSpec = Extract<WidgetSpec, { type: 'flow' }>;

export interface FlowWidgetProps {
  spec: FlowSpec;
}

export function FlowWidget({ spec }: FlowWidgetProps) {
  const [nodes, setNodes] = React.useState<FlowNodeSpec[]>(() => spec.nodes.map((n) => ({ ...n })));
  const [selectedId, setSelectedId] = React.useState<string | null>(spec.nodes[0] ? spec.nodes[0].id : null);

  React.useEffect(() => {
    setNodes(spec.nodes.map((n) => ({ ...n })));
    setSelectedId(spec.nodes[0] ? spec.nodes[0].id : null);
  }, [spec]);

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? null;

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <Badge tone="primary">
          {nodes.length} nodes · {spec.edges.length} edges (Zero-Dep SVG)
        </Badge>
      </div>

      <FlowCanvas
        nodes={nodes}
        edges={spec.edges}
        selectedNodeId={selectedId}
        onSelectNode={setSelectedId}
        onNodeMove={(nodeId, x, y) =>
          setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, x, y } : n)))
        }
        onResetLayout={() => setNodes(spec.nodes.map((n) => ({ ...n })))}
      />

      {selectedNode ? (
        <div
          data-flow-inspector="true"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <Badge tone="primary">{selectedNode.kind}</Badge>
            <strong className="text-foreground">{selectedNode.label}</strong>
            {selectedNode.subtitle ? <span className="text-muted-foreground">— {selectedNode.subtitle}</span> : null}
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            id={selectedNode.id} · ({selectedNode.x}, {selectedNode.y})
          </span>
        </div>
      ) : null}
    </CardSurface>
  );
}
