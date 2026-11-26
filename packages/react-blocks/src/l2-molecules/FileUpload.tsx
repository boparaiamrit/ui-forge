import * as React from 'react';
import { Icon } from '../l1-atoms/Icon';
import { Button } from '../l1-atoms/Button';
import { Badge } from '../l1-atoms/Badge';

export interface FileUploadProps {
  value: string;
  onUpload: (file: File) => Promise<{ fileId: string; fileName: string; sizeBytes: number }>;
  onChange: (value: string) => void;
  accept?: string;
  disabled?: boolean;
  id?: string;
}

export function FileUpload({
  value,
  onUpload,
  onChange,
  accept,
  disabled = false,
  id,
}: FileUploadProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [meta, setMeta] = React.useState<string>('');
  const [error, setError] = React.useState<string>('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await onUpload(file);
      setMeta(`${res.fileName} (${Math.max(1, Math.round(res.sizeBytes / 1024))} KB)`);
      onChange(res.fileId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        className="sr-only"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-border bg-surface-muted/30 px-3 py-2.5">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          {value ? (
            <>
              <Icon name="file-check" size={16} className="text-emerald-600" />
              <span className="truncate font-medium text-foreground">{meta || value}</span>
              <Badge tone="good">Uploaded</Badge>
            </>
          ) : (
            <span className="text-muted-foreground">Select CSV, HTML, or lure attachment</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            hierarchy="secondary"
            disabled={disabled}
            loading={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Icon name="upload" size={14} />
            {value ? 'Replace' : 'Upload File'}
          </Button>
          {value ? (
            <Button
              size="sm"
              hierarchy="tertiary"
              ariaLabel="Remove uploaded file"
              onClick={() => {
                setMeta('');
                onChange('');
              }}
            >
              <Icon name="x" size={14} />
            </Button>
          ) : null}
        </div>
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
