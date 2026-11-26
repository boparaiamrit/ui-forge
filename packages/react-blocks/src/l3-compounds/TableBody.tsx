import * as React from 'react';
import {
  computeSelectionFlags,
  formatInWorkspaceTimeZone,
  getVisibleTableColumns,
  hasPermission,
  type ActionSpec,
  type LocaleCode,
  type RoleProfile,
  type TableColumnSpec,
} from '@ui-forge/contracts';
import { Badge, type BadgeTone } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Checkbox } from '../l1-atoms/Checkbox';
import { Icon } from '../l1-atoms/Icon';
import { UserText } from '../l1-atoms/UserText';
import { DropdownMenu } from '../l2-molecules/DropdownMenu';

export interface TableBodyProps {
  rows: readonly Record<string, unknown>[];
  columns: readonly TableColumnSpec[];
  hiddenColumns?: readonly string[];
  rowActions?: readonly ActionSpec[];
  role?: RoleProfile;
  timeZone: string;
  locale?: LocaleCode;
  selectable?: boolean;
  selectedIds?: readonly string[];
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  minHeightPx?: number;
  maxHeightPx?: number;
  onSortChange?: (columnId: string) => void;
  onToggleRow?: (rowId: string, checked: boolean) => void;
  onToggleAll?: (checked: boolean) => void;
  onRowAction?: (action: ActionSpec, row: Record<string, unknown>) => void;
  onNavigate?: (to: string) => void;
}

function statusTone(val: string): BadgeTone {
  const s = val.toLowerCase();
  if (['running', 'active', 'reported', 'completed'].includes(s)) return 'good';
  if (['scheduled', 'onboarding', 'opened', 'delivered'].includes(s)) return 'primary';
  if (['clicked', 'draft'].includes(s)) return 'warn';
  if (['submitted', 'suppressed', 'failed'].includes(s)) return 'danger';
  return 'neutral';
}

export function TableBody({
  rows,
  columns,
  hiddenColumns = [],
  rowActions = [],
  role = 'admin',
  timeZone,
  locale = 'en',
  selectable = false,
  selectedIds = [],
  sortBy,
  sortDir,
  minHeightPx = 260,
  maxHeightPx = 560,
  onSortChange,
  onToggleRow,
  onToggleAll,
  onRowAction,
  onNavigate,
}: TableBodyProps) {
  const visibleColumns = React.useMemo(
    () => getVisibleTableColumns(columns, hiddenColumns),
    [columns, hiddenColumns],
  );
  const { allChecked, someChecked } = React.useMemo(
    () => computeSelectionFlags(rows, selectedIds),
    [rows, selectedIds],
  );

  const renderCell = (col: TableColumnSpec, row: Record<string, unknown>) => {
    const val = row[col.accessorKey];
    if (col.kind === 'link' && col.linkTemplate) {
      const target = col.linkTemplate.replace('{id}', String(row.id));
      return (
        <button
          type="button"
          onClick={() => onNavigate?.(target)}
          className="font-medium text-primary hover:underline text-start cursor-pointer"
        >
          <UserText text={String(val)} />
        </button>
      );
    }
    if (col.kind === 'user-text') return <UserText text={String(val)} className="font-medium" />;
    if (col.kind === 'status') return <Badge tone={statusTone(String(val))}>{String(val)}</Badge>;
    if (col.kind === 'badge') return <Badge tone="primary">{String(val)}</Badge>;
    if (col.kind === 'percent') return <span className="tabular-nums">{Number(val).toFixed(1)}%</span>;
    if (col.kind === 'number') return <span className="tabular-nums font-medium">{Number(val).toLocaleString()}</span>;
    if (col.kind === 'date-tz') {
      return (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatInWorkspaceTimeZone(String(val), timeZone, locale)}
        </span>
      );
    }
    if (col.kind === 'tags' && Array.isArray(val)) {
      return (
        <div className="flex flex-wrap gap-1">
          {val.slice(0, 3).map((tag) => (
            <Badge key={String(tag)} tone="neutral">
              {String(tag)}
            </Badge>
          ))}
        </div>
      );
    }
    return (
      <span dir={col.ltr ? 'ltr' : undefined} className={col.ltr ? 'font-mono text-xs' : ''}>
        {String(val)}
      </span>
    );
  };

  return (
    <div
      data-slot="table-scroll"
      className="w-full overflow-auto"
      style={{ minHeight: `${minHeightPx}px`, maxHeight: maxHeightPx ? `${maxHeightPx}px` : undefined }}
    >
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-surface-muted text-xs text-muted-foreground shadow-[inset_0_-1px_0_var(--hf-border)]">
          <tr>
            {selectable ? (
              <th className="w-10 px-4 py-2.5 text-start">
                <Checkbox
                  checked={allChecked}
                  indeterminate={someChecked}
                  ariaLabel="Select all rows"
                  onCheckedChange={(next) => onToggleAll?.(next)}
                />
              </th>
            ) : null}
            {visibleColumns.map((col) => {
              const isSorted = sortBy === col.id;
              const align = col.align === 'end' ? 'text-end' : 'text-start';
              return (
                <th key={col.id} className={`px-4 py-2.5 font-medium whitespace-nowrap ${align}`}>
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => onSortChange?.(col.id)}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      {col.header}
                      {isSorted ? (
                        <Icon name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'} size={12} />
                      ) : (
                        <Icon name="arrow-up-down" size={12} className="opacity-40" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
            {rowActions.length > 0 ? (
              <th className="px-4 py-2.5 text-end font-medium whitespace-nowrap">Actions</th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => {
            const rowId = String(row.id);
            const isSelected = selectedIds.includes(rowId);
            return (
              <tr
                key={rowId}
                data-row-id={rowId}
                className={`transition-colors hover:bg-surface-muted/40 ${isSelected ? 'bg-primary/5' : ''}`}
              >
                {selectable ? (
                  <td className="w-10 px-4 py-3">
                    <Checkbox
                      checked={isSelected}
                      ariaLabel={`Select row ${rowId}`}
                      onCheckedChange={(next) => onToggleRow?.(rowId, next)}
                    />
                  </td>
                ) : null}
                {visibleColumns.map((col) => (
                  <td key={col.id} className={`px-4 py-3 ${col.align === 'end' ? 'text-end' : 'text-start'}`}>
                    {renderCell(col, row)}
                  </td>
                ))}
                {rowActions.length > 0 ? (
                  <td className="px-4 py-3 text-end whitespace-nowrap">
                    {rowActions.length === 1 ? (
                      (() => {
                        const act = rowActions[0]!;
                        const allowed = hasPermission(act.permission, role);
                        return (
                          <span title={!allowed ? `Requires ${act.permission}` : undefined}>
                            <Button
                              size="sm"
                              hierarchy={act.hierarchy}
                              disabled={!allowed}
                              onClick={() => onRowAction?.(act, row)}
                            >
                              {!allowed ? <Icon name="lock" size={12} /> : null}
                              {act.label}
                            </Button>
                          </span>
                        );
                      })()
                    ) : (
                      <DropdownMenu
                        ariaLabel={`Row actions for ${rowId}`}
                        items={rowActions.map((act) => ({
                          id: act.id,
                          label: act.label,
                          destructive: act.hierarchy === 'destructive',
                          disabled: !hasPermission(act.permission, role),
                          disabledReason: act.permission,
                        }))}
                        onSelect={(actionId) => {
                          const found = rowActions.find((a) => a.id === actionId);
                          if (found) onRowAction?.(found, row);
                        }}
                      />
                    )}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
