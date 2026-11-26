import * as React from 'react';
import {
  hasPermission,
  type RibbonTabSpec,
  type RoleProfile,
  type UiAction,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { DropdownMenu } from '../l2-molecules/DropdownMenu';
import { ToggleGroup } from '../l2-molecules/ToggleGroup';

export interface RibbonBarProps {
  id: string;
  tabs: readonly RibbonTabSpec[];
  state: Record<string, string | boolean | number>;
  role?: RoleProfile;
  onAction: (action: UiAction) => void;
  onStateChange: (key: string, value: string | boolean | number) => void;
}

export function RibbonBar({
  id,
  tabs,
  state,
  role = 'admin',
  onAction,
  onStateChange,
}: RibbonBarProps) {
  const [activeTabId, setActiveTabId] = React.useState(tabs[0]?.id ?? '');
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  if (!activeTab) return null;

  return (
    <section
      data-slot="ribbon"
      data-ribbon-id={id}
      aria-label="Command Ribbon"
      className="min-w-0 rounded-xl border border-border bg-surface shadow-xs"
    >
      <div
        role="tablist"
        aria-label="Ribbon tabs"
        className="flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-border bg-surface-muted/40 px-3 pt-1.5"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTabId(tab.id)}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-t-md border-b-2 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-primary bg-surface text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge ? <Badge tone={active ? 'primary' : 'neutral'}>{tab.badge}</Badge> : null}
            </button>
          );
        })}
      </div>

      <div className="flex flex-nowrap sm:flex-wrap items-stretch gap-3 overflow-x-auto px-3 py-2.5">
        {activeTab.groups.map((grp, gIdx) => (
          <div
            key={grp.id}
            data-ribbon-group={grp.id}
            className={`flex shrink-0 flex-col justify-between gap-1.5 ${
              gIdx > 0 ? 'border-s border-border ps-3' : ''
            }`}
          >
            <div className="flex items-center gap-1.5">
              {grp.items.map((item) => {
                if (item.kind === 'button') {
                  const allowed = hasPermission(item.permission, role);
                  return (
                    <Button
                      key={item.id}
                      size="sm"
                      hierarchy={item.hierarchy}
                      disabled={!allowed}
                      onClick={() => onAction(item.action)}
                    >
                      {!allowed ? <Icon name="lock" size={12} /> : item.icon ? <Icon name={item.icon} size={13} /> : null}
                      <span>{item.label}</span>
                      {item.badge ? <Badge tone="neutral">{item.badge}</Badge> : null}
                    </Button>
                  );
                }
                if (item.kind === 'toggle-group') {
                  return (
                    <ToggleGroup
                      key={item.id}
                      ariaLabel={item.ariaLabel}
                      value={String(state[item.stateKey] ?? item.options[0]?.value ?? '')}
                      options={item.options}
                      onChange={(val) => onStateChange(item.stateKey, val)}
                    />
                  );
                }
                if (item.kind === 'menu') {
                  return (
                    <DropdownMenu
                      key={item.id}
                      triggerLabel={item.label}
                      ariaLabel={item.label}
                      align="start"
                      items={item.items.map((mi) => ({ id: mi.id, label: mi.label, destructive: mi.destructive }))}
                      onSelect={(selectedId) => {
                        const hit = item.items.find((mi) => mi.id === selectedId);
                        if (hit) onAction(hit.action);
                      }}
                    />
                  );
                }
                return (
                  <Badge key={item.id} tone={item.tone}>
                    {item.text}
                  </Badge>
                );
              })}
            </div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {grp.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
