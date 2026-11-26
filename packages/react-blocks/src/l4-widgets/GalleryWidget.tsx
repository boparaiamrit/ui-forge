import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  type PaginatedResult,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { HtmlPreviewFrame } from '../l1-atoms/HtmlPreviewFrame';
import { Icon } from '../l1-atoms/Icon';
import { Skeleton } from '../l1-atoms/Skeleton';
import { Accordion } from '../l2-molecules/Accordion';
import { EmptyState } from '../l2-molecules/EmptyState';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { ModalDialog } from '../l2-molecules/ModalDialog';
import { SearchInput } from '../l2-molecules/SearchInput';

export type GalleryWidgetSpec = Extract<WidgetSpec, { type: 'gallery' }>;

export interface GalleryWidgetProps {
  spec: GalleryWidgetSpec;
  workspaceId: string;
}

const GRID_COLS = {
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export function GalleryWidget({ spec, workspaceId }: GalleryWidgetProps) {
  const [search, setSearch] = React.useState('');
  const [previewItem, setPreviewItem] = React.useState<Record<string, unknown> | null>(null);

  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId, { search }),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<PaginatedResult<Record<string, unknown>>>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        search,
        pageSize: 12,
        signal,
      }),
  });

  if (query.isPending) return <Skeleton variant="gallery" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Library error'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const items = query.data.items;

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <div className="w-64">
          <SearchInput value={search} placeholder={spec.searchPlaceholder} onChange={setSearch} />
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No templates matched" description="Adjust your search query." actionLabel="Clear" onAction={() => setSearch('')} />
      ) : (
        <div className={`grid gap-4 ${GRID_COLS[spec.columns]}`}>
          {items.map((item) => (
            <div key={String(item.id)} className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-surface-muted/20 p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="primary">{String(item[spec.badgeKey] ?? '')}</Badge>
                  <Badge tone="warn">{String(item[spec.metaKey] ?? '')}</Badge>
                </div>
                <h4 className="text-sm font-semibold text-foreground">{String(item[spec.titleKey] ?? '')}</h4>
                <p className="text-xs text-muted-foreground">{String(item[spec.subtitleKey] ?? '')}</p>
              </div>
              {spec.previewHtmlKey ? (
                <Button size="sm" hierarchy="secondary" onClick={() => setPreviewItem(item)}>
                  <Icon name="eye" size={14} /> Preview Lure
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <Accordion
        items={[
          {
            id: 'governance',
            title: 'Library Scope & OWASP Sandboxing Policy',
            badge: 'Zero-XSS',
            content: 'Every shared simulation template renders inside an isolated sandbox="" iframe with scripts blocked and workspace-scoped metadata.',
          },
          {
            id: 'reusability',
            title: 'Framework Portability',
            badge: 'L0-L6',
            content: 'GalleryWidget compiles from pure YAML into both React 19 and Vue 3.5 using shared L0 contracts and L2 ModalDialog.',
          },
        ]}
      />

      <ModalDialog
        open={Boolean(previewItem)}
        title={String(previewItem?.[spec.titleKey] ?? 'Template Preview')}
        description={String(previewItem?.[spec.subtitleKey] ?? '')}
        width="lg"
        onClose={() => setPreviewItem(null)}
        footer={<Button hierarchy="primary" onClick={() => setPreviewItem(null)}>Close Preview</Button>}
      >
        {previewItem && spec.previewHtmlKey ? (
          <HtmlPreviewFrame html={String(previewItem[spec.previewHtmlKey] ?? '')} heightPx={260} />
        ) : null}
      </ModalDialog>
    </CardSurface>
  );
}
