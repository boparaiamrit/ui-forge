/**
 * L0 — Zero-Dependency Sortable List & Kanban Board State Engine (Navree sortable/ architecture)
 *
 * Pure immutable card/item moves with WIP limit enforcement and optimistic rollback helpers.
 */

export interface SortableItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  tone?: 'neutral' | 'primary' | 'good' | 'warn' | 'danger';
  assignee?: string;
}

export interface SortableColumn {
  id: string;
  title: string;
  maxItems?: number;
  items: SortableItem[];
}

export type SortableMoveResult =
  | { ok: true; columns: SortableColumn[]; fromColumnId: string; toColumnId: string }
  | { ok: false; reason: string };

export function moveSortableItem(
  columns: readonly SortableColumn[],
  itemId: string,
  toColumnId: string,
  toIndex?: number,
): SortableMoveResult {
  let moving: SortableItem | null = null;
  let fromColumnId = '';

  for (const col of columns) {
    const found = col.items.find((i) => i.id === itemId);
    if (found) {
      moving = found;
      fromColumnId = col.id;
      break;
    }
  }
  if (!moving) return { ok: false, reason: `Item "${itemId}" not found.` };

  const targetCol = columns.find((c) => c.id === toColumnId);
  if (!targetCol) return { ok: false, reason: `Column "${toColumnId}" not found.` };

  if (fromColumnId !== toColumnId && targetCol.maxItems !== undefined && targetCol.items.length >= targetCol.maxItems) {
    return {
      ok: false,
      reason: `Column "${targetCol.title}" is at its WIP limit (${targetCol.maxItems}).`,
    };
  }

  const nextColumns: SortableColumn[] = columns.map((col) => {
    const without = col.items.filter((i) => i.id !== itemId);
    if (col.id !== toColumnId) return { ...col, items: without };
    const idx = toIndex === undefined ? without.length : Math.max(0, Math.min(without.length, toIndex));
    const inserted = [...without.slice(0, idx), moving!, ...without.slice(idx)];
    return { ...col, items: inserted };
  });

  return { ok: true, columns: nextColumns, fromColumnId, toColumnId };
}
