import * as React from 'react';
import { Badge } from '../l1-atoms/Badge';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { ModalDialog } from '../l2-molecules/ModalDialog';

export interface CommandPaletteItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
}

export interface CommandPaletteProps {
  open: boolean;
  commands: readonly CommandPaletteItem[];
  onClose: () => void;
  onExecute: (id: string) => void;
}

export function CommandPalette({ open, commands, onClose, onExecute }: CommandPaletteProps) {
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
    );
  }, [commands, query]);

  return (
    <ModalDialog
      open={open}
      title="Command Palette"
      description="Jump to any module, switch theme presets, or run quick actions (Ctrl+K / Cmd+K)."
      width="md"
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="relative">
          <Icon name="search" size={16} className="pointer-events-none absolute start-3 top-2.5 text-muted-foreground" />
          <Input
            id="command-palette-search"
            value={query}
            placeholder="Type a page or command..."
            className="ps-9"
            onChange={setQuery}
          />
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-border rounded-lg border border-border">
          {filtered.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => {
                onExecute(cmd.id);
                onClose();
              }}
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start text-xs hover:bg-surface-muted cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Badge tone="neutral">{cmd.group}</Badge>
                <span className="font-medium text-foreground">{cmd.label}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                {cmd.shortcut ?? ''}
                <Icon name="corner-down-left" size={12} />
              </span>
            </button>
          ))}
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">No matching commands.</div>
          ) : null}
        </div>
      </div>
    </ModalDialog>
  );
}
