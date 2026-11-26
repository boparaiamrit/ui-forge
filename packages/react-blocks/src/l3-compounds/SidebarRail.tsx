import * as React from 'react';
import type { AppSpec } from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { Badge } from '../l1-atoms/Badge';
import { Icon } from '../l1-atoms/Icon';
import { Separator } from '../l1-atoms/Separator';
import { Combobox } from '../l2-molecules/Combobox';

export interface SidebarRailProps {
  brandName: string;
  groups: AppSpec['sidebar'];
  workspaces: AppSpec['workspaces'];
  activeWorkspaceId: string;
  activeRoute: string;
  collapsed: boolean;
  mobileOpen?: boolean;
  onNavigate: (to: string) => void;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
  onWorkspaceChange: (workspaceId: string) => void;
}

function navIconName(name: string): string {
  if (name === 'layout-dashboard') return 'layout';
  if (name === 'shield-alert') return 'shield';
  if (name === 'users') return 'users';
  return 'activity';
}

export function SidebarRail({
  brandName,
  groups,
  workspaces,
  activeWorkspaceId,
  activeRoute,
  collapsed,
  mobileOpen = false,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
  onWorkspaceChange,
}: SidebarRailProps) {
  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseMobile?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const renderInner = (isMobile: boolean) => {
    const compact = !isMobile && collapsed;
    return (
      <>
        <div className="flex h-14 items-center justify-between gap-2 px-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Icon name="shield-check" size={16} />
            </div>
            {!compact ? (
              <span className="truncate text-sm font-semibold tracking-tight text-foreground">{brandName}</span>
            ) : null}
          </div>
          {isMobile ? (
            <Button size="sm" hierarchy="tertiary" ariaLabel="Close navigation" onClick={() => onCloseMobile?.()} className="h-7 w-7 px-0">
              <Icon name="x" size={16} />
            </Button>
          ) : (
            <Button
              size="sm"
              hierarchy="tertiary"
              ariaLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={onToggleCollapse}
              className="h-7 w-7 px-0"
            >
              <Icon name={collapsed ? 'panel-left-open' : 'panel-left-close'} size={16} />
            </Button>
          )}
        </div>

        <Separator />

        {!compact ? (
          <div className="p-3">
            <Combobox
              ariaLabel="Active Workspace"
              clearable={false}
              value={activeWorkspaceId}
              options={workspaces.map((w) => ({ value: w.id, label: w.name, badge: w.domain }))}
              onChange={onWorkspaceChange}
            />
          </div>
        ) : null}

        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
          {groups.map((group) => (
            <div key={group.id} className="space-y-1">
              {!compact ? (
                <div className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </div>
              ) : null}
              {group.items.map((item) => {
                const active = activeRoute === item.to || activeRoute.startsWith(`${item.to}/`);
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.label}
                    onClick={() => onNavigate(item.to)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground'}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name={navIconName(item.icon)} size={16} />
                      {!compact ? <span className="truncate">{item.label}</span> : null}
                    </span>
                    {!compact && item.badge ? <Badge tone="primary">{item.badge}</Badge> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:flex h-dvh shrink-0 flex-col border-e border-border bg-surface transition-[width] duration-200 ${collapsed ? 'w-16' : 'w-64'}`}
      >
        {renderInner(false)}
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={() => onCloseMobile?.()} aria-hidden="true" />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            className="fixed inset-y-0 start-0 z-50 flex h-dvh w-64 max-w-[82vw] flex-col border-e border-border bg-surface shadow-2xl"
          >
            {renderInner(true)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
