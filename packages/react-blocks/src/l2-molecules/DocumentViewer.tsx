import * as React from 'react';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { HtmlPreviewFrame } from '../l1-atoms/HtmlPreviewFrame';
import { Icon } from '../l1-atoms/Icon';

export interface DocumentPageItem {
  title: string;
  html: string;
}

export interface DocumentViewerProps {
  title: string;
  subtitle?: string;
  pages: readonly DocumentPageItem[];
  onDownload?: () => void;
}

export function DocumentViewer({ title, subtitle, pages, onDownload }: DocumentViewerProps) {
  const [pageIdx, setPageIdx] = React.useState(0);
  const [zoom, setZoom] = React.useState(100);
  const safeIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const current = pages[safeIdx];

  const handlePrintPdf = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    if (!current || typeof Blob === 'undefined') return;
    const blob = new Blob([`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${pages.map((p) => p.html).join('<hr/>')}</body></html>`], {
      type: 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div data-slot="document-viewer" className="space-y-3 rounded-lg border border-border bg-surface p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-foreground">{title}</div>
          {subtitle ? <div className="truncate text-[11px] text-muted-foreground">{subtitle}</div> : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" hierarchy="tertiary" ariaLabel="Zoom out" disabled={zoom <= 75} onClick={() => setZoom((z) => Math.max(75, z - 25))}>
            <Icon name="zoom-out" size={14} />
          </Button>
          <Badge tone="neutral">{zoom}%</Badge>
          <Button size="sm" hierarchy="tertiary" ariaLabel="Zoom in" disabled={zoom >= 125} onClick={() => setZoom((z) => Math.min(125, z + 25))}>
            <Icon name="zoom-in" size={14} />
          </Button>
          <Button size="sm" hierarchy="secondary" disabled={safeIdx <= 0} onClick={() => setPageIdx((i) => Math.max(0, i - 1))}>
            <Icon name="chevron-left" size={13} />
          </Button>
          <span className="px-1 text-[11px] tabular-nums text-foreground">
            Page {safeIdx + 1} / {Math.max(1, pages.length)}
          </span>
          <Button size="sm" hierarchy="secondary" disabled={safeIdx >= pages.length - 1} onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}>
            <Icon name="chevron-right" size={13} />
          </Button>
          <Button size="sm" hierarchy="primary" onClick={handlePrintPdf}>
            <Icon name="printer" size={13} />
            Export Document
          </Button>
        </div>
      </div>

      {current ? (
        <div className="overflow-auto" style={{ transform: zoom === 100 ? undefined : `scale(${zoom / 100})`, transformOrigin: 'top left' }}>
          <HtmlPreviewFrame html={current.html} title={current.title} heightPx={260} />
        </div>
      ) : null}
    </div>
  );
}
