import * as React from 'react';
import type { SortableColumn } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Icon } from '../l1-atoms/Icon';

export interface SortableBoardProps {
  columns: readonly SortableColumn[];
  onMove: (itemId: string, toColumnId: string) => void;
  disabled?: boolean;
  busyItemId?: string | null;
}

export function SortableBoard({
  columns,
  onMove,
  disabled = false,
  busyItemId = null,
}: SortableBoardProps) {
  const [dragItemId, setDragItemId] = React.useState<string | null>(null);
  const [overColId, setOverColId] = React.useState<string | null>(null);

  return (
    <div
      data-sortable-board="true"
      className="flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible md:pb-0"
    >
      {columns.map((col, colIdx) => {
        const atLimit = col.maxItems !== undefined && col.items.length >= col.maxItems;
        const isOver = overColId === col.id;
        const prevCol = colIdx > 0 ? columns[colIdx - 1] : null;
        const nextCol = colIdx < columns.length - 1 ? columns[colIdx + 1] : null;

        return (
          <div
            key={col.id}
            data-kanban-col={col.id}
            onDragOver={(e) => {
              if (disabled) return;
              e.preventDefault();
              setOverColId(col.id);
            }}
            onDragLeave={() => setOverColId((cur) => (cur === col.id ? null : cur))}
            onDrop={(e) => {
              e.preventDefault();
              const itemId = dragItemId || e.dataTransfer.getData('text/plain');
              setDragItemId(null);
              setOverColId(null);
              if (itemId && !disabled) onMove(itemId, col.id);
            }}
            className={`flex min-w-[268px] shrink-0 md:min-w-0 flex-col gap-2.5 rounded-lg border p-3 transition-colors ${isOver ? 'border-primary bg-primary/5' : 'border-border bg-surface-muted/30'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Icon name="kanban" size={14} className="text-muted-foreground" />
                <h4 className="truncate text-xs font-semibold uppercase tracking-wide text-foreground">
                  {col.title}
                </h4>
              </div>
              <Badge tone={atLimit ? 'warn' : 'neutral'}>
                {col.maxItems !== undefined ? `${col.items.length}/${col.maxItems}` : col.items.length}
              </Badge>
            </div>

            <div className="flex flex-col gap-2 min-h-[7rem]">
              {col.items.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-border p-4 text-[11px] text-muted-foreground">
                  Drop card here
                </div>
              ) : (
                col.items.map((item) => (
                  <CardSurface
                    key={item.id}
                    className={`p-3 space-y-2 transition-opacity ${busyItemId === item.id ? 'opacity-60' : ''}`}
                  >
                    <div
                      data-kanban-item={item.id}
                      draggable={!disabled}
                      onDragStart={(e) => {
                        setDragItemId(item.id);
                        e.dataTransfer.setData('text/plain', item.id);
                      }}
                      onDragEnd={() => {
                        setDragItemId(null);
                        setOverColId(null);
                      }}
                      className="space-y-1.5 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground leading-snug">{item.title}</span>
                        {item.badge ? <Badge tone={item.tone ? item.tone : 'primary'}>{item.badge}</Badge> : null}
                      </div>
                      {item.subtitle ? <p className="text-[11px] text-muted-foreground">{item.subtitle}</p> : null}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-muted-foreground truncate">
                          {item.assignee ? item.assignee : 'Unassigned'}
                        </span>
                        <div className="flex items-center gap-1">
                          {prevCol ? (
                            <Button
                              size="sm"
                              hierarchy="tertiary"
                              disabled={disabled}
                              ariaLabel={`Move ${item.title} to ${prevCol.title}`}
                              onClick={() => onMove(item.id, prevCol.id)}
                              className="h-6 w-6 px-0"
                            >
                              <Icon name="arrow-left" size={12} />
                            </Button>
                          ) : null}
                          {nextCol ? (
                            <Button
                              size="sm"
                              hierarchy="tertiary"
                              disabled={disabled}
                              ariaLabel={`Move ${item.title} to ${nextCol.title}`}
                              onClick={() => onMove(item.id, nextCol.id)}
                              className="h-6 w-6 px-0"
                            >
                              <Icon name="arrow-right" size={12} />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </CardSurface>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
