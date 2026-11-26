import * as React from 'react';
import { Button } from '../l1-atoms/Button';
import { Badge } from '../l1-atoms/Badge';
import { Checkbox } from '../l1-atoms/Checkbox';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { SearchInput } from '../l2-molecules/SearchInput';

export interface SavedTableView {
  id: string;
  name: string;
  search: string;
  filters: Record<string, string | string[]>;
  hiddenColumns: string[];
}

export interface TableToolbarProps {
  search: string;
  totalCount: number;
  searchPlaceholder?: string;
  hasActiveFilters?: boolean;
  columns?: readonly { id: string; header: string; hideable?: boolean }[];
  hiddenColumns?: readonly string[];
  savedViews?: readonly SavedTableView[];
  activeViewId?: string;
  canExport?: boolean;
  onSearchChange: (value: string) => void;
  onResetFilters?: () => void;
  onRefresh?: () => void;
  onToggleColumn?: (columnId: string, visible: boolean) => void;
  onSaveView?: (name: string) => void;
  onSelectView?: (viewId: string) => void;
  onExportCsv?: () => void;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
}

export function TableToolbar({
  search,
  totalCount,
  searchPlaceholder,
  hasActiveFilters = false,
  columns = [],
  hiddenColumns = [],
  savedViews = [],
  activeViewId = '',
  canExport = false,
  onSearchChange,
  onResetFilters,
  onRefresh,
  onToggleColumn,
  onSaveView,
  onSelectView,
  onExportCsv,
  filters,
  actions,
}: TableToolbarProps) {
  const [viewDraft, setViewDraft] = React.useState('');
  const [openPanel, setOpenPanel] = React.useState<'views' | 'columns' | null>(null);
  const hostRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!openPanel) return;
    const onDoc = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) setOpenPanel(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPanel(null);
    };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [openPanel]);

  return (
    <div ref={hostRef} className="flex flex-col gap-3 border-b border-border p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2.5 min-w-0 w-full sm:w-auto sm:min-w-[14rem]">
          <SearchInput value={search} placeholder={searchPlaceholder} onChange={onSearchChange} />
          <Badge tone="neutral">{totalCount} records</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && onResetFilters ? (
            <Button size="sm" hierarchy="tertiary" onClick={onResetFilters}>
              <Icon name="rotate-ccw" size={14} />
              Reset Filters
            </Button>
          ) : null}

          {onSaveView && onSelectView ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPanel === 'views'}
                onClick={() => setOpenPanel((p) => (p === 'views' ? null : 'views'))}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted cursor-pointer"
              >
                <Icon name="bookmark" size={14} />
                Views ({savedViews.length})
              </button>
              {openPanel === 'views' ? (
                <div className="absolute end-0 top-full z-50 mt-1 w-64 rounded-lg border border-border bg-surface p-3 shadow-lg space-y-2.5">
                  <div className="text-xs font-semibold text-foreground">Saved Views</div>
                  <div className="space-y-1">
                    {savedViews.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground">No saved views yet.</p>
                    ) : (
                      savedViews.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            onSelectView(v.id);
                            setOpenPanel(null);
                          }}
                          className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-start text-xs cursor-pointer ${activeViewId === v.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-surface-muted'}`}
                        >
                          <span className="truncate">{v.name}</span>
                          {activeViewId === v.id ? <Badge tone="primary">Active</Badge> : null}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 border-t border-border pt-2">
                    <Input
                      id="saved-view-name-input"
                      value={viewDraft}
                      placeholder="View name..."
                      onChange={setViewDraft}
                      className="h-8 text-xs"
                    />
                    <Button
                      size="sm"
                      hierarchy="primary"
                      disabled={!viewDraft.trim()}
                      onClick={() => {
                        onSaveView(viewDraft.trim());
                        setViewDraft('');
                      }}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {columns.length > 0 && onToggleColumn ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={openPanel === 'columns'}
                onClick={() => setOpenPanel((p) => (p === 'columns' ? null : 'columns'))}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted cursor-pointer"
              >
                <Icon name="columns" size={14} />
                Columns
              </button>
              {openPanel === 'columns' ? (
                <div className="absolute end-0 top-full z-50 mt-1 w-52 rounded-lg border border-border bg-surface p-2.5 shadow-lg space-y-1.5">
                  <div className="text-xs font-semibold text-foreground">Toggle Columns</div>
                  {columns
                    .filter((c) => c.hideable !== false)
                    .map((col) => {
                      const visible = !hiddenColumns.includes(col.id);
                      return (
                        <label
                          key={col.id}
                          className="flex items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-surface-muted cursor-pointer"
                        >
                          <Checkbox
                            checked={visible}
                            onCheckedChange={(next) => onToggleColumn(col.id, next)}
                          />
                          <span>{col.header}</span>
                        </label>
                      );
                    })}
                </div>
              ) : null}
            </div>
          ) : null}

          {canExport && onExportCsv ? (
            <Button size="sm" hierarchy="secondary" onClick={onExportCsv}>
              <Icon name="download" size={14} />
              Export CSV
            </Button>
          ) : null}

          {onRefresh ? (
            <Button size="sm" hierarchy="secondary" ariaLabel="Refresh table" onClick={onRefresh}>
              <Icon name="refresh" size={14} />
            </Button>
          ) : null}
          {actions}
        </div>
      </div>
      {filters ? <div>{filters}</div> : null}
    </div>
  );
}
