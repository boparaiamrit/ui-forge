import * as React from 'react';

export interface ContextMenuItem {
  id: string;
  label: string;
  destructive?: boolean;
  disabled?: boolean;
}

export interface ContextMenuProps {
  items: readonly ContextMenuItem[];
  ariaLabel?: string;
  onSelect: (id: string) => void;
  children?: React.ReactNode;
}

export function ContextMenu({ items, ariaLabel = 'Context menu', onSelect, children }: ContextMenuProps) {
  const [pos, setPos] = React.useState<{ x: number; y: number } | null>(null);

  React.useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPos(null); };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('click', close); window.removeEventListener('keydown', onKey); };
  }, [pos]);

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        setPos({ x: e.clientX, y: e.clientY });
      }}
      className="contents"
    >
      {children}
      {pos ? (
        <div
          role="menu"
          aria-label={ariaLabel}
          style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
          className="fixed z-50 min-w-[168px] rounded-lg border border-border bg-surface p-1 shadow-xl"
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setPos(null);
                onSelect(item.id);
              }}
              className={`flex w-full items-center rounded-md px-2.5 py-1.5 text-start text-xs cursor-pointer disabled:opacity-45 ${
                item.destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground hover:bg-surface-muted'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
