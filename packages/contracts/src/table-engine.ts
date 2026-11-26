/**
 * L0 — Zero-Dependency Table Core Model
 *
 * Replaces @tanstack/react-table and @tanstack/vue-table with shared deterministic helpers.
 */

import type { TableColumnSpec } from './dsl-schema';

export function getVisibleTableColumns(
  columns: readonly TableColumnSpec[],
  hiddenColumns: readonly string[],
): TableColumnSpec[] {
  return columns.filter((c) => !hiddenColumns.includes(c.id));
}

export function computeSelectionFlags(
  rows: readonly Record<string, unknown>[],
  selectedIds: readonly string[],
): { allChecked: boolean; someChecked: boolean } {
  if (rows.length === 0) return { allChecked: false, someChecked: false };
  const selectedCount = rows.filter((r) => selectedIds.includes(String(r.id))).length;
  return {
    allChecked: selectedCount === rows.length,
    someChecked: selectedCount > 0 && selectedCount < rows.length,
  };
}
