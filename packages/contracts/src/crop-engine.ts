/**
 * L0 — Zero-Dependency Image Cropper Pan/Zoom Geometry Engine
 *
 * Replaces `react-easy-crop` (1 file in UI Forge apps/web) with pure deterministic
 * pan/zoom clamping and output crop rectangle calculations for HTML5 Canvas export.
 */

export interface CropTransform {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export function clampCropTransform(
  transform: CropTransform,
  viewportPx: number,
  minZoom = 1,
  maxZoom = 3,
): CropTransform {
  const zoom = Math.max(minZoom, Math.min(maxZoom, Number(transform.zoom.toFixed(2))));
  const maxPan = Math.round(((zoom - 1) * viewportPx) / 2);
  return {
    zoom,
    offsetX: Math.max(-maxPan, Math.min(maxPan, Math.round(transform.offsetX))),
    offsetY: Math.max(-maxPan, Math.min(maxPan, Math.round(transform.offsetY))),
  };
}

export function computeCropSourceRect(
  naturalW: number,
  naturalH: number,
  viewportPx: number,
  transform: CropTransform,
): { sx: number; sy: number; sw: number; sh: number } {
  const safeW = Math.max(1, naturalW);
  const safeH = Math.max(1, naturalH);
  const baseSide = Math.min(safeW, safeH);
  const sw = Math.max(1, Math.round(baseSide / transform.zoom));
  const sh = sw;
  const centerX = safeW / 2 - (transform.offsetX / Math.max(1, viewportPx)) * sw;
  const centerY = safeH / 2 - (transform.offsetY / Math.max(1, viewportPx)) * sh;
  return {
    sx: Math.max(0, Math.min(safeW - sw, Math.round(centerX - sw / 2))),
    sy: Math.max(0, Math.min(safeH - sh, Math.round(centerY - sh / 2))),
    sw,
    sh,
  };
}
