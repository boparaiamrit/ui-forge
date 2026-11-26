<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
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
import ToastHost from '../l2-molecules/ToastHost.vue';
import CommandPalette, { type CommandPaletteItem } from '../l3-compounds/CommandPalette.vue';
import PageHeader from '../l3-compounds/PageHeader.vue';
import SidebarRail from '../l3-compounds/SidebarRail.vue';
import ThemeCustomizer from '../l3-compounds/ThemeCustomizer.vue';

const props = withDefaults(
  defineProps<{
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
  }>(),
  { themeConfig: () => ({ ...DEFAULT_THEME_CONFIG }) },
);

const emit = defineEmits<{
  navigate: [to: string];
  headerAction: [action: ActionSpec];
  workspaceChange: [workspaceId: string];
  localeChange: [locale: LocaleCode];
  roleChange: [role: RoleProfile];
  themeConfigChange: [next: ThemeConfig];
  simulateTokenExpiry: [];
  toggleTheme: [];
}>();

const collapsed = ref(false);
const mobileNavOpen = ref(false);
const paletteOpen = ref(false);
const themeOpen = ref(false);

function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    paletteOpen.value = !paletteOpen.value;
  }
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

const commands = computed<CommandPaletteItem[]>(() => {
  const navCmds = props.appSpec.sidebar.flatMap((g) =>
    g.items.map((i) => ({ id: `nav:${i.to}`, label: i.label, group: g.label })),
  );
  const themeCmds = THEME_PRESETS.map((p) => ({
    id: `theme:${p.id}`,
    label: `Switch theme to ${p.label}`,
    group: 'Theme',
  }));
  return [...navCmds, ...themeCmds];
});

function executeCommand(id: string) {
  if (id.startsWith('nav:')) emit('navigate', id.slice(4));
  else if (id.startsWith('theme:')) {
    const preset = id.slice(6) as ThemeConfig['preset'];
    emit('themeConfigChange', { ...props.themeConfig, preset, customPrimaryHex: undefined });
  }
}
</script>

<template>
  <div :dir="dirForLocale(locale)" class="flex h-dvh w-full overflow-hidden bg-background text-foreground">
    <SidebarRail
      :brand-name="appSpec.name"
      :groups="appSpec.sidebar"
      :workspaces="appSpec.workspaces"
      :active-workspace-id="activeWorkspaceId"
      :active-route="activeRoute"
      :collapsed="collapsed"
      :mobile-open="mobileNavOpen"
      @navigate="(to) => { mobileNavOpen = false; emit('navigate', to); }"
      @toggle-collapse="collapsed = !collapsed"
      @close-mobile="mobileNavOpen = false"
      @workspace-change="emit('workspaceChange', $event)"
    />
    <div class="flex min-w-0 flex-1 flex-col overflow-y-auto">
      <PageHeader
        :title="pageTitle"
        :subtitle="pageSubtitle"
        :breadcrumbs="breadcrumbs"
        :actions="headerActions"
        :locale="locale"
        :role="role"
        :dark="dark"
        :time-zone="timeZone"
        :engine-badge="engineBadge"
        @action="emit('headerAction', $event)"
        @navigate="emit('navigate', $event)"
        @locale-change="emit('localeChange', $event)"
        @role-change="emit('roleChange', $event)"
        @simulate-token-expiry="emit('simulateTokenExpiry')"
        @open-command-palette="paletteOpen = true"
        @open-theme-customizer="themeOpen = true"
        @open-mobile-nav="mobileNavOpen = true"
        @toggle-theme="emit('toggleTheme')"
      />
      <main class="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <slot />
      </main>
    </div>
    <CommandPalette :open="paletteOpen" :commands="commands" @close="paletteOpen = false" @execute="executeCommand" />
    <ThemeCustomizer :open="themeOpen" :config="themeConfig" @close="themeOpen = false" @change="emit('themeConfigChange', $event)" />
    <ToastHost />
  </div>
</template>
