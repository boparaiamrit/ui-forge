import * as React from 'react';
import { ICON_PATHS } from '@ui-forge/contracts';

export interface HtmlPreviewFrameProps {
  html: string;
  title?: string;
  heightPx?: number;
  viewport?: 'desktop' | 'mobile';
  allowViewportToggle?: boolean;
}

export function HtmlPreviewFrame({
  html,
  title = 'Sandboxed HTML Preview',
  heightPx = 300,
  viewport: initialViewport = 'desktop',
  allowViewportToggle = true,
}: HtmlPreviewFrameProps) {
  const [viewport, setViewport] = React.useState<'desktop' | 'mobile'>(initialViewport);
  const wrappedDoc = React.useMemo(
    () => `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;background:#fff;line-height:1.5;}</style></head><body>${html}</body></html>`,
    [html],
  );

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface-muted/40">
      <div className="flex items-center justify-between border-b border-border bg-surface px-3 py-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" className="text-success" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON_PATHS['shield-check'] }} />
          {title} · <span className="font-mono text-[10px]">sandbox=&quot;&quot;</span>
        </span>
        {allowViewportToggle ? (
          <div className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-muted/60 p-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-label="Desktop preview"
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] cursor-pointer ${
                viewport === 'desktop' ? 'bg-surface font-medium text-foreground shadow-xs' : 'text-muted-foreground'
              }`}
            >
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON_PATHS.monitor }} /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-label="Mobile preview"
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] cursor-pointer ${
                viewport === 'mobile' ? 'bg-surface font-medium text-foreground shadow-xs' : 'text-muted-foreground'
              }`}
            >
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON_PATHS.smartphone }} /> Mobile
            </button>
          </div>
        ) : null}
      </div>
      <div className="flex justify-center p-2">
        <iframe
          title={title}
          sandbox=""
          srcDoc={wrappedDoc}
          style={{ height: `${heightPx}px`, width: viewport === 'mobile' ? '375px' : '100%' }}
          className="rounded border border-border bg-white transition-all"
        />
      </div>
    </div>
  );
}
