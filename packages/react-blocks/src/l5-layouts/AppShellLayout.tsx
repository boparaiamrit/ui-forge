import * as React from 'react';
import {
  DEFAULT_THEME_CONFIG,
  dirForLocale,
  THEME_PRESETS,
  type ActionSpec,
  type AppSpec,
  type LocaleCode,
  type RoleProfile,
  type ThemeConfig,
} from '@ui-forge/contracts';
import { ToastHost } from '../l2-molecules/ToastHost';
import { CommandPalette, type CommandPaletteItem } from '../l3-compounds/CommandPalette';
import { PageHeader } from '../l3-compounds/PageHeader';
import { SidebarRail } from '../l3-compounds/SidebarRail';
import { ThemeCustomizer } from '../l3-compounds/ThemeCustomizer';

export interface AppShellLayoutProps {
  appSpec: AppSpec;
  activeRoute: string;
  activeWorkspaceId: string;
  pageTitle: string;
  pageSubtitle?: string;
  breadcrumbs: readonly { label: string; to?: string }[];
  headerActions?: readonly ActionSpec[];
  locale: LocaleCode;
  role: RoleProfile;
  dark: boolean;
  themeConfig?: ThemeConfig;
  timeZone: string;
  engineBadge?: string;
  onNavigate: (to: string) => void;
  onHeaderAction: (action: ActionSpec) => void;
  onWorkspaceChange: (workspaceId: string) => void;
  onLocaleChange: (locale: LocaleCode) => void;
  onRoleChange: (role: RoleProfile) => void;
  onThemeConfigChange?: (next: ThemeConfig) => void;
  onSimulateTokenExpiry?: () => void;
  onToggleTheme: () => void;
  children?: React.ReactNode;
}

export function AppShellLayout({
  appSpec,
  activeRoute,
  activeWorkspaceId,
  pageTitle,
  pageSubtitle,
  breadcrumbs,
  headerActions,
  locale,
  role,
  dark,
  themeConfig = DEFAULT_THEME_CONFIG,
  timeZone,
  engineBadge,
  onNavigate,
  onHeaderAction,
  onWorkspaceChange,
  onLocaleChange,
  onRoleChange,
  onThemeConfigChange,
  onSimulateTokenExpiry,
  onToggleTheme,
  children,
}: AppShellLayoutProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [themeOpen, setThemeOpen] = React.useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const commands = React.useMemo<CommandPaletteItem[]>(() => {
    const navCmds = appSpec.sidebar.flatMap((g) =>
      g.items.map((i) => ({ id: `nav:${i.to}`, label: i.label, group: g.label })),
    );
    const themeCmds = THEME_PRESETS.map((p) => ({
      id: `theme:${p.id}`,
      label: `Switch theme to ${p.label}`,
      group: 'Theme',
    }));
    return [...navCmds, ...themeCmds];
  }, [appSpec.sidebar]);

  const executeCommand = (id: string) => {
    if (id.startsWith('nav:')) onNavigate(id.slice(4));
    else if (id.startsWith('theme:')) {
      const preset = id.slice(6) as ThemeConfig['preset'];
      onThemeConfigChange?.({ ...themeConfig, preset, customPrimaryHex: undefined });
    }
  };

  return (
    <div dir={dirForLocale(locale)} className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      <SidebarRail
        brandName={appSpec.name}
        groups={appSpec.sidebar}
        workspaces={appSpec.workspaces}
        activeWorkspaceId={activeWorkspaceId}
        activeRoute={activeRoute}
        collapsed={collapsed}
        mobileOpen={mobileNavOpen}
        onNavigate={(to) => { setMobileNavOpen(false); onNavigate(to); }}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onCloseMobile={() => setMobileNavOpen(false)}
        onWorkspaceChange={onWorkspaceChange}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <PageHeader
          title={pageTitle}
          subtitle={pageSubtitle}
          breadcrumbs={breadcrumbs}
          actions={headerActions}
          locale={locale}
          role={role}
          dark={dark}
          timeZone={timeZone}
          engineBadge={engineBadge}
          onAction={onHeaderAction}
          onNavigate={onNavigate}
          onLocaleChange={onLocaleChange}
          onRoleChange={onRoleChange}
          onSimulateTokenExpiry={onSimulateTokenExpiry}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          onOpenThemeCustomizer={() => setThemeOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onToggleTheme={onToggleTheme}
        />
        <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">{children}</main>
      </div>
      <CommandPalette
        open={paletteOpen}
        commands={commands}
        onClose={() => setPaletteOpen(false)}
        onExecute={executeCommand}
      />
      <ThemeCustomizer
        open={themeOpen}
        config={themeConfig}
        onClose={() => setThemeOpen(false)}
        onChange={(next) => onThemeConfigChange?.(next)}
      />
      <ToastHost />
    </div>
  );
}
