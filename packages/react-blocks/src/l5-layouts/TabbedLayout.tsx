import * as React from 'react';
import type { PageTabSpec } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';

export interface TabbedLayoutProps {
  tabs: readonly PageTabSpec[];
  activeTabId: string;
  onTabChange: (tabId: string) => void;
  children?: React.ReactNode;
}

export function TabbedLayout({ tabs, activeTabId, onTabChange, children }: TabbedLayoutProps) {
  return (
    <div className="space-y-5 min-w-0">
      <div role="tablist" className="flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-border">
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-2 border-b-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              <span>{tab.label}</span>
              {tab.badge ? <Badge tone={active ? 'primary' : 'neutral'}>{tab.badge}</Badge> : null}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="space-y-5">
        {children}
      </div>
    </div>
  );
}
