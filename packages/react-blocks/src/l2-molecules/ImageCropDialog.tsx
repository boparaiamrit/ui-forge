import * as React from 'react';
import { clampCropTransform, computeCropSourceRect, type CropTransform } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface ImageCropDialogProps {
  open: boolean;
  imageUrl: string;
  title?: string;
  circular?: boolean;
  onClose: () => void;
  onConfirm: (croppedDataUrl: string, transform: CropTransform) => void;
}

const VIEWPORT = 240;

export function ImageCropDialog({
  open,
  imageUrl,
  title = 'Crop Brand Logo / Avatar',
  circular = true,
  onClose,
  onConfirm,
}: ImageCropDialogProps) {
  const [transform, setTransform] = React.useState<CropTransform>({ zoom: 1.25, offsetX: 0, offsetY: 0 });
  const [drag, setDrag] = React.useState<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const exportCrop = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const img = imgRef.current;
    if (ctx && img && img.naturalWidth > 0) {
      const rect = computeCropSourceRect(img.naturalWidth, img.naturalHeight, VIEWPORT, transform);
      ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, 256, 256);
    } else if (ctx) {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 256, 256);
    }
    onConfirm(canvas.toDataURL('image/png'), transform);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-slot="image-crop-dialog"
        className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon name="crop" size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          </div>
          <Button size="sm" hierarchy="tertiary" ariaLabel="Close cropper" onClick={onClose}>
            <Icon name="x" size={15} />
          </Button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div
            onPointerDown={(e) => setDrag({ x: e.clientX, y: e.clientY, origX: transform.offsetX, origY: transform.offsetY })}
            onPointerMove={(e) => {
              if (!drag) return;
              setTransform((cur) =>
                clampCropTransform({
                  zoom: cur.zoom,
                  offsetX: drag.origX + (e.clientX - drag.x),
                  offsetY: drag.origY + (e.clientY - drag.y),
                }, VIEWPORT),
              );
            }}
            onPointerUp={() => setDrag(null)}
            onPointerLeave={() => setDrag(null)}
            style={{ width: `${VIEWPORT}px`, height: `${VIEWPORT}px` }}
            className="relative overflow-hidden rounded-lg border border-border bg-slate-900 select-none cursor-grab active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Crop source"
              draggable={false}
              className="h-full w-full object-cover pointer-events-none"
              style={{
                transform: `translate(${transform.offsetX}px, ${transform.offsetY}px) scale(${transform.zoom})`,
              }}
            />
            <div
              className={`pointer-events-none absolute inset-4 border-2 border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.45)] ${circular ? 'rounded-full' : 'rounded-lg'}`}
            />
          </div>

          <div className="flex w-full items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground">Zoom</span>
            <input
              type="range"
              aria-label="Crop zoom"
              min={1}
              max={3}
              step={0.05}
              value={transform.zoom}
              onChange={(e) =>
                setTransform((cur) => clampCropTransform({ ...cur, zoom: Number(e.target.value) }, VIEWPORT))
              }
              className="flex-1 accent-primary cursor-pointer"
            />
            <Badge tone="neutral">{transform.zoom.toFixed(2)}×</Badge>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
          <Button size="sm" hierarchy="secondary" onClick={onClose}>Cancel</Button>
          <Button size="sm" hierarchy="primary" onClick={exportCrop}>Apply Crop</Button>
        </div>
      </div>
    </div>
  );
}
