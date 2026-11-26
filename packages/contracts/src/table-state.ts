/**
 * L0 — Pure Table URL Sync & Saved Views State Helpers
 *
 * Extracted from L4 DataTableWidget so both React and Vue targets share identical
 * deterministic URL encoding/decoding and Saved View persistence.
 */

export interface TableUrlState {
  search: string;
  page: number;
  sortBy?: string;
  sortDir: 'asc' | 'desc';
  filters: Record<string, string | string[]>;
}

export interface SavedTableView {
  id: string;
  name: string;
  search: string;
  filters: Record<string, string | string[]>;
  hiddenColumns: string[];
}

export function readTableUrlState(searchStr: string, widgetId: string, enabled: boolean): TableUrlState {
  if (!enabled) {
    return { search: '', page: 1, sortBy: undefined, sortDir: 'asc', filters: {} };
  }
  const sp = new URLSearchParams(searchStr);
  const pfx = `${widgetId}_`;
  const filters: Record<string, string | string[]> = {};
  for (const [k, v] of sp.entries()) {
    if (k.startsWith(`${pfx}f_`)) {
      const key = k.slice(`${pfx}f_`.length);
      filters[key] = v.includes(',') && key.endsWith('Multi') ? v.split(',').filter(Boolean) : v;
    }
  }
  return {
    search: sp.get(`${pfx}q`) ?? '',
    page: Math.max(1, Number(sp.get(`${pfx}page`) ?? 1)),
    sortBy: sp.get(`${pfx}sort`) ?? undefined,
    sortDir: sp.get(`${pfx}dir`) === 'desc' ? 'desc' : 'asc',
    filters,
  };
}

export function buildTableUrlSearch(currentSearch: string, widgetId: string, state: TableUrlState): string {
  const sp = new URLSearchParams(currentSearch);
  const pfx = `${widgetId}_`;
  for (const k of Array.from(sp.keys())) {
    if (k.startsWith(pfx)) sp.delete(k);
  }
  if (state.search) sp.set(`${pfx}q`, state.search);
  if (state.page > 1) sp.set(`${pfx}page`, String(state.page));
  if (state.sortBy) {
    sp.set(`${pfx}sort`, state.sortBy);
    sp.set(`${pfx}dir`, state.sortDir);
  }
  for (const [k, v] of Object.entries(state.filters)) {
    if (typeof v === 'string' && v && v !== 'all') {
      sp.set(`${pfx}f_${k}`, v);
    } else if (Array.isArray(v) && v.length > 0) {
      sp.set(`${pfx}f_${k}`, v.join(','));
    }
  }
  return sp.toString();
}

export function loadSavedTableViews(widgetId: string): SavedTableView[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(`hf-forge:views:${widgetId}`);
    return raw ? (JSON.parse(raw) as SavedTableView[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedTableViews(widgetId: string, views: readonly SavedTableView[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`hf-forge:views:${widgetId}`, JSON.stringify(views));
    }
  } catch {
    // ignore storage errors
  }
}
