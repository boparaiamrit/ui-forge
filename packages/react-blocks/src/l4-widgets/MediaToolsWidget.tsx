import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { buildQueryKey, emitToast, executeQuery, type WidgetSpec } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { QrCode } from '../l1-atoms/QrCode';
import { Skeleton } from '../l1-atoms/Skeleton';
import { DocumentViewer, type DocumentPageItem } from '../l2-molecules/DocumentViewer';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { ImageCropDialog } from '../l2-molecules/ImageCropDialog';
import { MarkdownView } from '../l2-molecules/MarkdownView';

export type MediaToolsSpec = Extract<WidgetSpec, { type: 'media-tools' }>;

export interface MediaToolsWidgetProps {
  spec: MediaToolsSpec;
  workspaceId: string;
}

const SAMPLE_BRAND_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#0b7a3e"/></linearGradient></defs><rect width="320" height="320" fill="url(#g)"/><path d="M160 56 248 92v68c0 54-36 94-88 110-52-16-88-56-88-110V92Z" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-width="8"/><path d="m124 162 24 24 52-52" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>',
)}`;

export function MediaToolsWidget({ spec, workspaceId }: MediaToolsWidgetProps) {
  const [qrUrl, setQrUrl] = React.useState(spec.defaultQrUrl);
  const [cropOpen, setCropOpen] = React.useState(false);
  const [croppedUrl, setCroppedUrl] = React.useState<string>(SAMPLE_BRAND_SVG);
  const [cropCount, setCropCount] = React.useState(0);

  const docQuery = useQuery({
    queryKey: buildQueryKey(['studio', 'policy-doc'], workspaceId),
    staleTime: 30_000,
    queryFn: ({ signal }) =>
      executeQuery<{ title: string; subtitle: string; pages: DocumentPageItem[] }>({
        endpoint: spec.documentEndpoint,
        workspaceId,
        signal,
      }),
  });

  if (docQuery.isPending) return <Skeleton variant="media-tools" />;
  if (docQuery.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Media tools error'}
        message={docQuery.error.message}
        widgetId={spec.id}
        onRetry={() => void docQuery.refetch()}
      />
    );
  }

  return (
    <div data-media-tools-widget="true" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CardSurface elevated className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Quishing QR Code Encoder</h3>
            <Badge tone="primary">ISO 18004 SVG</Badge>
          </div>
          <Input
            id="qr-url-input"
            value={qrUrl}
            ariaLabel="QR code URL"
            placeholder="https://portal.ae.uiforge.dev/..."
            onChange={setQrUrl}
          />
          <div className="flex items-center justify-center py-1">
            <QrCode value={qrUrl} sizePx={164} label="Quishing lure QR" />
          </div>
        </CardSurface>

        <CardSurface elevated className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Brand Cropper</h3>
            <Badge tone={cropCount > 0 ? 'good' : 'neutral'}>{cropCount > 0 ? `Cropped (${cropCount})` : 'Canvas'}</Badge>
          </div>
          <div className="flex flex-col items-center gap-3 py-2">
            <img
              src={croppedUrl}
              alt="Brand logo preview"
              data-cropped-preview="true"
              className="h-28 w-28 rounded-full border-2 border-primary/40 object-cover shadow-sm"
            />
            <Button size="sm" hierarchy="secondary" onClick={() => setCropOpen(true)}>
              <Icon name="crop" size={14} />
              Open Image Cropper
            </Button>
          </div>
        </CardSurface>

        <CardSurface elevated className="space-y-2 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Safe GFM Markdown</h3>
            <Badge tone="good">Zero-XSS AST</Badge>
          </div>
          <MarkdownView content={spec.markdownSample} />
        </CardSurface>
      </div>

      <DocumentViewer
        title={docQuery.data.title}
        subtitle={docQuery.data.subtitle}
        pages={docQuery.data.pages}
      />

      <ImageCropDialog
        open={cropOpen}
        imageUrl={SAMPLE_BRAND_SVG}
        title="Crop Workspace Brand Crest"
        circular
        onClose={() => setCropOpen(false)}
        onConfirm={(dataUrl, tf) => {
          setCroppedUrl(dataUrl);
          setCropCount((c) => c + 1);
          emitToast({ tone: 'good', title: 'Brand logo cropped', description: `Exported 256×256 PNG at ${tf.zoom.toFixed(2)}× zoom.` });
        }}
      />
    </div>
  );
}
