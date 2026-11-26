import * as React from 'react';
import {
  computeOrgTreeLayout,
  ORG_NODE_H,
  ORG_NODE_W,
  type OrgNodeInput,
  type PositionedOrgNode,
} from '@ui-forge/contracts';
import { Avatar } from '../l1-atoms/Avatar';
import { Badge } from '../l1-atoms/Badge';
import { Icon } from '../l1-atoms/Icon';

export interface OrgChartCanvasProps {
  root: OrgNodeInput;
  selectedId?: string | null;
  onSelectNode?: (node: PositionedOrgNode) => void;
}

export function OrgChartCanvas({ root, selectedId = null, onSelectNode }: OrgChartCanvasProps) {
  const [collapsedIds, setCollapsedIds] = React.useState<string[]>([]);
  const layout = React.useMemo(() => computeOrgTreeLayout(root, collapsedIds), [root, collapsedIds]);

  const toggleCollapse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div data-slot="org-chart" className="overflow-x-auto rounded-lg border border-border bg-surface-muted/25 p-2">
      <div className="relative" style={{ width: `${layout.width}px`, height: `${layout.height}px` }}>
        <svg data-org-svg="true" width={layout.width} height={layout.height} className="pointer-events-none absolute inset-0">
          {layout.edges.map((edge) => (
            <path
              key={edge.id}
              d={edge.path}
              fill="none"
              stroke="var(--hf-border, #94a3b8)"
              strokeWidth={1.8}
            />
          ))}
        </svg>

        {layout.nodes.map((node) => {
          const selected = selectedId === node.id;
          const riskTone = node.riskScore >= 60 ? 'danger' : node.riskScore >= 40 ? 'warn' : 'good';
          return (
            <div
              key={node.id}
              data-org-node-id={node.id}
              onClick={() => onSelectNode?.(node)}
              style={{
                left: `${node.x}px`,
                top: `${node.y}px`,
                width: `${ORG_NODE_W}px`,
                height: `${ORG_NODE_H}px`,
              }}
              className={`absolute flex flex-col justify-between rounded-lg border bg-surface p-2.5 shadow-sm transition-shadow cursor-pointer ${
                selected ? 'border-primary ring-2 ring-ring/30' : 'border-border hover:border-primary/60'
              }`}
            >
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onSelectNode?.(node); }}
                className="flex items-center gap-2 min-w-0 text-left cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Avatar name={node.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-foreground">{node.name}</div>
                  <div className="truncate text-[10px] text-muted-foreground">{node.role}</div>
                </div>
              </button>
              <div className="flex items-center justify-between gap-1">
                <Badge tone={riskTone}>Risk {node.riskScore}</Badge>
                {node.childCount > 0 ? (
                  <button
                    type="button"
                    aria-label={node.collapsed ? `Expand ${node.name} reports` : `Collapse ${node.name} reports`}
                    onClick={(e) => toggleCollapse(node.id, e)}
                    className="inline-flex items-center gap-0.5 rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground hover:bg-primary/10 cursor-pointer"
                  >
                    <Icon name={node.collapsed ? 'plus' : 'minus'} size={10} />
                    {node.childCount}
                  </button>
                ) : (
                  <span className="text-[10px] text-muted-foreground">{node.department}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
