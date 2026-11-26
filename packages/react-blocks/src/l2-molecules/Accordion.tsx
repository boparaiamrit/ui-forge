import * as React from 'react';
import { Badge } from '../l1-atoms/Badge';
import { Icon } from '../l1-atoms/Icon';

export interface AccordionItemSpec {
  id: string;
  title: string;
  badge?: string;
  content: string;
}

export interface AccordionProps {
  items: readonly AccordionItemSpec[];
  defaultOpenId?: string;
}

export function Accordion({ items, defaultOpenId }: AccordionProps) {
  const [openId, setOpenId] = React.useState<string | null>(defaultOpenId ?? items[0]?.id ?? null);
  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-surface">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-start text-xs font-semibold text-foreground hover:bg-surface-muted/40 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {item.title}
                {item.badge ? <Badge tone="neutral">{item.badge}</Badge> : null}
              </span>
              <Icon name="chevron-down" size={14} className={`text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen ? <div className="px-4 pb-3 text-xs leading-relaxed text-muted-foreground">{item.content}</div> : null}
          </div>
        );
      })}
    </div>
  );
}
