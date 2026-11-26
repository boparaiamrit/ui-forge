import {
  SUPPORTED_LOCALES,
  translateLabel,
  type ActionSpec,
  type LocaleCode,
  type RoleProfile,
} from '@ui-forge/contracts';
import { Avatar } from '../l1-atoms/Avatar';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { Kbd } from '../l1-atoms/Kbd';
import { ActionBar } from '../l2-molecules/ActionBar';
import { Combobox } from '../l2-molecules/Combobox';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs: readonly { label: string; to?: string }[];
  actions?: readonly ActionSpec[];
  locale: LocaleCode;
  role: RoleProfile;
  dark: boolean;
  timeZone: string;
  engineBadge?: string;
  onAction: (action: ActionSpec) => void;
  onNavigate: (to: string) => void;
  onLocaleChange: (locale: LocaleCode) => void;
  onRoleChange: (role: RoleProfile) => void;
  onSimulateTokenExpiry?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenThemeCustomizer?: () => void;
  onOpenMobileNav?: () => void;
  onToggleTheme: () => void;
}

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Role: Admin (Full)' },
  { value: 'analyst', label: 'Role: Analyst (Read-only)' },
  { value: 'locked', label: 'Role: Locked (No Recipients)' },
];

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions = [],
  locale,
  role,
  dark,
  timeZone,
  engineBadge = 'React 19 + Vite + TanStack',
  onAction,
  onNavigate,
  onLocaleChange,
  onRoleChange,
  onSimulateTokenExpiry,
  onOpenCommandPalette,
  onOpenThemeCustomizer,
  onOpenMobileNav,
  onToggleTheme,
}: PageHeaderProps) {
  return (
    <header className="md:sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="flex flex-wrap min-h-13 items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2">
        <div className="flex items-center gap-2 min-w-0">
          {onOpenMobileNav ? (
            <Button size="sm" hierarchy="secondary" ariaLabel="Open navigation" onClick={onOpenMobileNav} className="md:hidden h-8 w-8 px-0 shrink-0">
              <Icon name="menu" size={16} />
            </Button>
          ) : null}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0 truncate">
            {breadcrumbs.map((crumb, idx) => (
              <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5 truncate">
                {idx > 0 ? <Icon name="chevron-right" size={14} className="opacity-60 rtl:rotate-180 shrink-0" /> : null}
                {crumb.to ? (
                  <button type="button" onClick={() => onNavigate(crumb.to!)} className="hover:text-foreground cursor-pointer truncate">
                    {translateLabel(crumb.label, locale)}
                  </button>
                ) : (
                  <span className="font-medium text-foreground truncate">{translateLabel(crumb.label, locale)}</span>
                )}
              </span>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="hidden sm:inline-flex"><Badge tone="primary">{engineBadge}</Badge></span>
          <span className="hidden lg:inline-flex"><Badge tone="neutral">{timeZone}</Badge></span>

          {onOpenCommandPalette ? (
            <Button size="sm" hierarchy="secondary" ariaLabel="Command Palette" onClick={onOpenCommandPalette}>
              <Icon name="command" size={14} />
              <span className="hidden xl:inline-flex"><Kbd keys={['Ctrl', 'K']} /></span>
            </Button>
          ) : null}

          <div className="hidden sm:block w-44">
            <Combobox
              ariaLabel="RBAC Role Profile"
              clearable={false}
              value={role}
              options={ROLE_OPTIONS}
              onChange={(v) => onRoleChange(v as RoleProfile)}
            />
          </div>

          <div className="w-24 sm:w-32">
            <Combobox
              ariaLabel="Interface Language"
              clearable={false}
              value={locale}
              options={SUPPORTED_LOCALES.map((l) => ({ value: l.code, label: l.label }))}
              onChange={(v) => onLocaleChange(v as LocaleCode)}
            />
          </div>

          {onSimulateTokenExpiry ? (
            <span className="hidden lg:inline-flex">
              <Button size="sm" hierarchy="secondary" onClick={onSimulateTokenExpiry}>
                <Icon name="key" size={14} />
                Test 401→429 Refresh
              </Button>
            </span>
          ) : null}

          {onOpenThemeCustomizer ? (
            <Button size="sm" hierarchy="secondary" ariaLabel="Customize theme" onClick={onOpenThemeCustomizer}>
              <Icon name="palette" size={14} />
              <span className="hidden sm:inline">Theme</span>
            </Button>
          ) : null}

          <Button size="sm" hierarchy="secondary" ariaLabel="Toggle theme" onClick={onToggleTheme}>
            <Icon name={dark ? 'sun' : 'moon'} size={14} />
          </Button>

          <Avatar name={role === 'admin' ? 'Security Admin' : role === 'analyst' ? 'SOC Analyst' : 'Locked User'} size="sm" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-border/60 px-3 sm:px-6 py-3 sm:py-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">{translateLabel(title, locale)}</h1>
            {role !== 'admin' ? (
              <Badge tone="warn">
                <Icon name="shield" size={12} className="me-1" />
                {role}
              </Badge>
            ) : null}
          </div>
          {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {actions.length > 0 ? <ActionBar role={role} actions={actions} onTrigger={onAction} /> : null}
      </div>
    </header>
  );
}
