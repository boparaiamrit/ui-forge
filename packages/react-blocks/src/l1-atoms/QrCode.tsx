import * as React from 'react';
import { encodeQrMatrix } from '@ui-forge/contracts';

export interface QrCodeProps {
  value: string;
  sizePx?: number;
  label?: string;
  className?: string;
}

export function QrCode({
  value,
  sizePx = 176,
  label = 'QR Code',
  className = '',
}: QrCodeProps) {
  const qr = React.useMemo(() => encodeQrMatrix(value), [value]);
  const quiet = 4;
  const total = qr.size + quiet * 2;

  const rects: { x: number; y: number }[] = [];
  for (let r = 0; r < qr.size; r += 1) {
    const row = qr.modules[r]!;
    for (let c = 0; c < qr.size; c += 1) {
      if (row[c]) rects.push({ x: c + quiet, y: r + quiet });
    }
  }

  return (
    <div
      data-slot="qr-code"
      data-qr-version={qr.version}
      data-qr-size={qr.size}
      className={`inline-flex flex-col items-center gap-1.5 rounded-lg border border-border bg-white p-2.5 shadow-2xs ${className}`}
    >
      <svg
        viewBox={`0 0 ${total} ${total}`}
        width={sizePx}
        height={sizePx}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`${label}: ${value}`}
      >
        <rect x={0} y={0} width={total} height={total} fill="#ffffff" />
        {rects.map((pt, idx) => (
          <rect key={idx} x={pt.x} y={pt.y} width={1} height={1} fill="#0f172a" />
        ))}
      </svg>
      <span className="max-w-[180px] truncate font-mono text-[10px] text-slate-600">
        v{qr.version} · {qr.size}×{qr.size}
      </span>
    </div>
  );
}
