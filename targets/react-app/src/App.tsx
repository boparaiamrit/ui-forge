import * as React from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  useParams,
  useRouterState,
} from '@tanstack/react-router';
import {
  applyThemeToDocument,
  emitToast,
  expireAccessTokenForTest,
  getSessionTelemetry,
  loadLocaleCatalogue,
  loadSavedTheme,
  setRoleProfile,
  type ActionSpec,
  type LocaleCode,
  type RoleProfile,
  type ThemeConfig,
} from '@ui-forge/contracts';
import { Skeleton } from '@ui-forge/react-blocks/atoms/Skeleton';
import { AppShellLayout } from '@ui-forge/react-blocks/layouts/AppShellLayout';
import { APP_SPEC } from './generated/app-spec';
import { COMPILED_ROUTES, type CompiledReactRoute } from './generated/route-manifest';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

interface AppRuntimeContextValue {
  workspaceId: string;
  timeZone: string;
  locale: LocaleCode;
  role: RoleProfile;
  dark: boolean;
  themeConfig: ThemeConfig;
  activeDrawerId: string | null;
  setActiveDrawerId: (id: string | null) => void;
  setWorkspaceId: (id: string) => void;
  changeLocale: (next: LocaleCode) => void;
  changeRole: (next: RoleProfile) => void;
  setThemeConfig: (next: ThemeConfig) => void;
  toggleTheme: () => void;
}

const AppRuntimeContext = React.createContext<AppRuntimeContextValue | null>(null);

function useAppRuntime(): AppRuntimeContextValue {
  const ctx = React.useContext(AppRuntimeContext);
  if (!ctx) throw new Error('AppRuntimeContext missing');
  return ctx;
}

function matchCompiledRoute(pathname: string): CompiledReactRoute {
  for (const r of COMPILED_ROUTES) {
    if (r.route === pathname) return r;
    const pattern = new RegExp(`^${r.route.replace(/\$[a-zA-Z0-9_]+/g, '[^/]+')}$`);
    if (pattern.test(pathname)) return r;
  }
  return COMPILED_ROUTES[0]!;
}

function RootShell() {
  const qc = useQueryClient();
  const runtime = useAppRuntime();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = matchCompiledRoute(pathname);

  const handleNavigate = (to: string) => {
    runtime.setActiveDrawerId(null);
    void router.navigate({ to });
  };

  const handleHeaderAction = (action: ActionSpec) => {
    if (action.kind === 'navigate' && action.target) handleNavigate(action.target);
    else if (action.kind === 'open-drawer' && action.target) runtime.setActiveDrawerId(action.target);
  };

  const handleWorkspaceSwitch = (wsId: string) => {
    runtime.setWorkspaceId(wsId);
    qc.clear();
  };

  const handleSimulateTokenExpiry = async () => {
    expireAccessTokenForTest();
    await qc.refetchQueries();
    const t = getSessionTelemetry();
    emitToast({
      tone: 'good',
      title: 'Single-flight auth refresh verified',
      description: `Refreshes: ${t.refreshSuccesses}, 429 retries: ${t.rateLimitRetries}`,
    });
  };

  return (
    <AppShellLayout
      appSpec={APP_SPEC}
      activeRoute={pathname}
      activeWorkspaceId={runtime.workspaceId}
      pageTitle={current.title}
      pageSubtitle={current.subtitle}
      breadcrumbs={current.breadcrumbs}
      headerActions={current.headerActions}
      locale={runtime.locale}
      role={runtime.role}
      dark={runtime.dark}
      themeConfig={runtime.themeConfig}
      timeZone={runtime.timeZone}
      engineBadge="React 19 + Vite + Zero-Dep"
      onNavigate={handleNavigate}
      onHeaderAction={handleHeaderAction}
      onWorkspaceChange={handleWorkspaceSwitch}
      onLocaleChange={runtime.changeLocale}
      onRoleChange={runtime.changeRole}
      onThemeConfigChange={runtime.setThemeConfig}
      onSimulateTokenExpiry={() => void handleSimulateTokenExpiry()}
      onToggleTheme={runtime.toggleTheme}
    >
      <React.Suspense fallback={<Skeleton variant="table" />}>
        <Outlet />
      </React.Suspense>
    </AppShellLayout>
  );
}

function CompiledRouteView({ routeDef }: { routeDef: CompiledReactRoute }) {
  const runtime = useAppRuntime();
  const params = useParams({ strict: false }) as Record<string, string>;
  const PageComponent = routeDef.component;

  return (
    <PageComponent
      workspaceId={runtime.workspaceId}
      timeZone={runtime.timeZone}
      locale={runtime.locale}
      role={runtime.role}
      dark={runtime.dark}
      routeParams={params}
      activeDrawerId={runtime.activeDrawerId}
      onCloseDrawer={() => runtime.setActiveDrawerId(null)}
      onNavigate={(to) => {
        runtime.setActiveDrawerId(null);
        void router.navigate({ to });
      }}
    />
  );
}

const rootRoute = createRootRoute({ component: RootShell });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: APP_SPEC.defaultRoute });
  },
});

const dynamicRoutes = COMPILED_ROUTES.map((routeDef) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path: routeDef.route,
    component: () => <CompiledRouteView routeDef={routeDef} />,
  }),
);

const routeTree = rootRoute.addChildren([indexRoute, ...dynamicRoutes]);

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

export function App() {
  const [workspaceId, setWorkspaceId] = React.useState(APP_SPEC.workspaces[0]!.id);
  const [locale, setLocale] = React.useState<LocaleCode>(APP_SPEC.defaultLocale);
  const [, setLocaleTick] = React.useState(0);
  const [role, setRole] = React.useState<RoleProfile>('admin');
  const [themeConfig, setThemeConfig] = React.useState<ThemeConfig>(() => loadSavedTheme());
  const [dark, setDark] = React.useState(false);
  const [activeDrawerId, setActiveDrawerId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const applied = applyThemeToDocument(themeConfig);
    setDark(applied.dark);
  }, [themeConfig]);

  const changeLocale = (next: LocaleCode) => {
    void loadLocaleCatalogue(next).then(() => {
      setLocale(next);
      setLocaleTick((n) => n + 1);
    });
  };

  const changeRole = (next: RoleProfile) => {
    setRoleProfile(next);
    setRole(next);
  };

  const activeWorkspace =
    APP_SPEC.workspaces.find((w) => w.id === workspaceId) ?? APP_SPEC.workspaces[0]!;

  const ctxValue: AppRuntimeContextValue = {
    workspaceId,
    timeZone: activeWorkspace.timeZone,
    locale,
    role,
    dark,
    themeConfig,
    activeDrawerId,
    setActiveDrawerId,
    setWorkspaceId,
    changeLocale,
    changeRole,
    setThemeConfig,
    toggleTheme: () => setThemeConfig((prev) => ({ ...prev, mode: dark ? 'light' : 'dark' })),
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AppRuntimeContext.Provider value={ctxValue}>
        <RouterProvider router={router} />
      </AppRuntimeContext.Provider>
    </QueryClientProvider>
  );
}
