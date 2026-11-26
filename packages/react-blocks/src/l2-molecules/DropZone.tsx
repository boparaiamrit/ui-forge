import * as React from 'react';
import { uploadMultipartFile } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { ProgressBar } from '../l1-atoms/ProgressBar';

export interface UploadedDropFile {
  fileId: string;
  fileName: string;
  sizeBytes: number;
}

export interface DropZoneProps {
  endpoint: string;
  workspaceId: string;
  accept?: string;
  maxFiles?: number;
  maxSizeMb?: number;
  label?: string;
  hint?: string;
  disabled?: boolean;
  onUploaded?: (files: UploadedDropFile[]) => void;
}

export function DropZone({
  endpoint,
  workspaceId,
  accept = '.csv,.xlsx,.json',
  maxFiles = 5,
  maxSizeMb = 10,
  label = 'Drag & drop CSV or directory files here',
  hint = 'Supports CSV, XLSX, or JSON up to 10 MB · Auto-validated against tenant schema',
  disabled = false,
  onUploaded,
}: DropZoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [files, setFiles] = React.useState<UploadedDropFile[]>([]);

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0 || disabled) return;
    setError(null);
    const chosen = Array.from(list).slice(0, maxFiles);
    const oversized = chosen.find((f) => f.size > maxSizeMb * 1024 * 1024);
    if (oversized) {
      setError(`"${oversized.name}" exceeds ${maxSizeMb} MB limit.`);
      return;
    }
    setUploading(true);
    try {
      const done: UploadedDropFile[] = [];
      for (const file of chosen) {
        done.push(await uploadMultipartFile({ endpoint, file, workspaceId }));
      }
      const next = [...files, ...done].slice(0, maxFiles);
      setFiles(next);
      onUploaded?.(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div data-slot="drop-zone" className="space-y-2.5">
      <div
        role="region"
        aria-label={label}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void handleFiles(e.dataTransfer.files); }}
        className={`flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-all ${
          dragging
            ? 'hf-drop-active border-primary bg-primary/10 scale-[1.01]'
            : 'border-border bg-surface-muted/35 hover:border-primary/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={maxFiles > 1}
          accept={accept}
          disabled={disabled}
          className="sr-only"
          aria-label="Choose files to upload"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12 text-primary">
          <Icon name="upload" size={18} />
        </span>
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-foreground">{label}</p>
          <p className="text-[11px] text-muted-foreground">{hint}</p>
        </div>
        <Button size="sm" hierarchy="secondary" disabled={disabled || uploading} loading={uploading} onClick={() => inputRef.current?.click()}>
          Browse Files
        </Button>
      </div>

      {uploading ? <ProgressBar value={68} label="Uploading & validating batch..." tone="primary" showValue /> : null}
      {error ? <p role="alert" className="text-xs font-medium text-destructive">{error}</p> : null}

      {files.length > 0 ? (
        <ul className="space-y-1.5">
          {files.map((f) => (
            <li key={f.fileId} className="hf-animate-in flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Icon name="file-text" size={14} className="shrink-0 text-primary" />
                <span className="truncate font-medium text-foreground">{f.fileName}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{Math.max(1, Math.round(f.sizeBytes / 1024))} KB</span>
              </div>
              <Badge tone="good">Staged</Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
