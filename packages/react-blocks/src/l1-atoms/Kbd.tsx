export interface KbdProps {
  keys: readonly string[];
}

export function Kbd({ keys }: KbdProps) {
  return (
    <span data-slot="kbd" className="inline-flex items-center gap-0.5">
      {keys.map((k) => (
        <kbd
          key={k}
          className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface-muted px-1 font-mono text-[10px] font-semibold text-muted-foreground shadow-2xs"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}
