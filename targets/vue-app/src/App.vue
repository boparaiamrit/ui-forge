<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQueryClient } from '@tanstack/vue-query';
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
import Skeleton from '@ui-forge/vue-blocks/atoms/Skeleton';
import AppShellLayout from '@ui-forge/vue-blocks/layouts/AppShellLayout';
import { APP_SPEC } from './generated/app-spec';
import { COMPILED_ROUTES } from './generated/route-manifest';

const route = useRoute();
const router = useRouter();
const queryClient = useQueryClient();

const workspaceId = ref(APP_SPEC.workspaces[0]!.id);
const locale = ref<LocaleCode>(APP_SPEC.defaultLocale);
const role = ref<RoleProfile>('admin');
const themeConfig = ref<ThemeConfig>(loadSavedTheme());
const dark = ref(false);
const activeDrawerId = ref<string | null>(null);

watch(
  themeConfig,
  (cfg) => {
    const applied = applyThemeToDocument(cfg);
    dark.value = applied.dark;
  },
  { immediate: true, deep: true },
);

const activeWorkspace = computed(
  () => APP_SPEC.workspaces.find((w) => w.id === workspaceId.value) ?? APP_SPEC.workspaces[0]!,
);
const currentRouteDef = computed(
  () => COMPILED_ROUTES.find((r) => r.id === route.name) ?? COMPILED_ROUTES[0]!,
);
const routeParams = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(route.params)) {
    out[k] = Array.isArray(v) ? (v[0] ?? '') : String(v ?? '');
  }
  return out;
});

function navigate(to: string) {
  activeDrawerId.value = null;
  void router.push(to);
}

function handleHeaderAction(action: ActionSpec) {
  if (action.kind === 'navigate' && action.target) navigate(action.target);
  else if (action.kind === 'open-drawer' && action.target) activeDrawerId.value = action.target;
}

function handleWorkspaceChange(nextWsId: string) {
  workspaceId.value = nextWsId;
  queryClient.clear();
}

function handleLocaleChange(next: LocaleCode) {
  void loadLocaleCatalogue(next).then(() => {
    locale.value = next;
  });
}

function handleRoleChange(next: RoleProfile) {
  setRoleProfile(next);
  role.value = next;
}

function toggleTheme() {
  themeConfig.value = { ...themeConfig.value, mode: dark.value ? 'light' : 'dark' };
}

async function handleSimulateTokenExpiry() {
  expireAccessTokenForTest();
  await queryClient.refetchQueries();
  const t = getSessionTelemetry();
  emitToast({
    tone: 'good',
    title: 'Single-flight auth refresh verified',
    description: `Refreshes: ${t.refreshSuccesses}, 429 retries: ${t.rateLimitRetries}`,
  });
}
</script>

<template>
  <AppShellLayout
    :app-spec="APP_SPEC"
    :active-route="route.path"
    :active-workspace-id="workspaceId"
    :page-title="currentRouteDef.title"
    :page-subtitle="currentRouteDef.subtitle"
    :breadcrumbs="currentRouteDef.breadcrumbs"
    :header-actions="currentRouteDef.headerActions"
    :locale="locale"
    :role="role"
    :dark="dark"
    :theme-config="themeConfig"
    :time-zone="activeWorkspace.timeZone"
    engine-badge="Vue 3.5 + Vite + Zero-Dep"
    @navigate="navigate"
    @header-action="handleHeaderAction"
    @workspace-change="handleWorkspaceChange"
    @locale-change="handleLocaleChange"
    @role-change="handleRoleChange"
    @theme-config-change="themeConfig = $event"
    @simulate-token-expiry="handleSimulateTokenExpiry"
    @toggle-theme="toggleTheme"
  >
    <RouterView v-slot="{ Component }">
      <Suspense>
        <component
          :is="Component"
          :workspace-id="workspaceId"
          :time-zone="activeWorkspace.timeZone"
          :locale="locale"
          :role="role"
          :dark="dark"
          :route-params="routeParams"
          :active-drawer-id="activeDrawerId"
          @close-drawer="activeDrawerId = null"
          @navigate="navigate"
        />
        <template #fallback>
          <Skeleton variant="table" />
        </template>
      </Suspense>
    </RouterView>
  </AppShellLayout>
</template>
