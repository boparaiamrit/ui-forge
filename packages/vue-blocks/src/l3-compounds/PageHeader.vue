<script setup lang="ts">
import {
  SUPPORTED_LOCALES,
  translateLabel,
  type ActionSpec,
  type LocaleCode,
  type RoleProfile,
} from '@ui-forge/contracts';
import Avatar from '../l1-atoms/Avatar.vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import Kbd from '../l1-atoms/Kbd.vue';
import ActionBar from '../l2-molecules/ActionBar.vue';
import Combobox from '../l2-molecules/Combobox.vue';

withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    breadcrumbs: readonly { label: string; to?: string }[];
    actions?: readonly ActionSpec[];
    locale: LocaleCode;
    role: RoleProfile;
    dark: boolean;
    timeZone: string;
    engineBadge?: string;
  }>(),
  {
    actions: () => [],
    engineBadge: 'Vue 3.5 + Vite + Zero-Dep',
  },
);

const emit = defineEmits<{
  action: [action: ActionSpec];
  navigate: [to: string];
  localeChange: [locale: LocaleCode];
  roleChange: [role: RoleProfile];
  simulateTokenExpiry: [];
  openCommandPalette: [];
  openThemeCustomizer: [];
  openMobileNav: [];
  toggleTheme: [];
}>();

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Role: Admin (Full)' },
  { value: 'analyst', label: 'Role: Analyst (Read-only)' },
  { value: 'locked', label: 'Role: Locked (No Recipients)' },
];

const LOCALE_OPTIONS = SUPPORTED_LOCALES.map((l) => ({ value: l.code, label: l.label }));
</script>

<template>
  <header class="md:sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
    <div class="flex flex-wrap min-h-13 items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2">
      <div class="flex items-center gap-2 min-w-0">
        <Button size="sm" hierarchy="secondary" aria-label="Open navigation" class-name="md:hidden h-8 w-8 px-0 shrink-0" @click="emit('openMobileNav')">
          <Icon name="menu" :size="16" />
        </Button>
        <nav aria-label="Breadcrumb" class="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0 truncate">
          <span v-for="(crumb, idx) in breadcrumbs" :key="`${crumb.label}-${idx}`" class="inline-flex items-center gap-1.5 truncate">
            <Icon v-if="idx > 0" name="chevron-right" :size="14" class-name="opacity-60 rtl:rotate-180 shrink-0" />
            <button v-if="crumb.to" type="button" class="hover:text-foreground cursor-pointer truncate" @click="emit('navigate', crumb.to)">
              {{ translateLabel(crumb.label, locale) }}
            </button>
            <span v-else class="font-medium text-foreground truncate">{{ translateLabel(crumb.label, locale) }}</span>
          </span>
        </nav>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span class="hidden sm:inline-flex"><Badge tone="good">{{ engineBadge }}</Badge></span>
        <span class="hidden lg:inline-flex"><Badge tone="neutral">{{ timeZone }}</Badge></span>

        <Button size="sm" hierarchy="secondary" aria-label="Command Palette" @click="emit('openCommandPalette')">
          <Icon name="command" :size="14" />
          <span class="hidden xl:inline-flex"><Kbd :keys="['Ctrl', 'K']" /></span>
        </Button>

        <div class="hidden sm:block w-44">
          <Combobox aria-label="RBAC Role Profile" :clearable="false" :value="role" :options="ROLE_OPTIONS" @change="emit('roleChange', $event as RoleProfile)" />
        </div>

        <div class="w-24 sm:w-32">
          <Combobox aria-label="Interface Language" :clearable="false" :value="locale" :options="LOCALE_OPTIONS" @change="emit('localeChange', $event as LocaleCode)" />
        </div>

        <span class="hidden lg:inline-flex">
          <Button size="sm" hierarchy="secondary" @click="emit('simulateTokenExpiry')">
            <Icon name="key" :size="14" />
            Test 401→429 Refresh
          </Button>
        </span>

        <Button size="sm" hierarchy="secondary" aria-label="Customize theme" @click="emit('openThemeCustomizer')">
          <Icon name="palette" :size="14" />
          <span class="hidden sm:inline">Theme</span>
        </Button>

        <Button size="sm" hierarchy="secondary" aria-label="Toggle theme" @click="emit('toggleTheme')">
          <Icon :name="dark ? 'sun' : 'moon'" :size="14" />
        </Button>

        <Avatar :name="role === 'admin' ? 'Security Admin' : role === 'analyst' ? 'SOC Analyst' : 'Locked User'" size="sm" />
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-border/60 px-3 sm:px-6 py-3 sm:py-4">
      <div class="space-y-0.5">
        <div class="flex items-center gap-2">
          <h1 class="text-lg font-semibold tracking-tight text-foreground">{{ translateLabel(title, locale) }}</h1>
          <Badge v-if="role !== 'admin'" tone="warn">
            <Icon name="shield" :size="12" class-name="me-1" />
            {{ role }}
          </Badge>
        </div>
        <p v-if="subtitle" class="text-xs text-muted-foreground">{{ subtitle }}</p>
      </div>
      <ActionBar v-if="actions.length > 0" :role="role" :actions="actions" @trigger="emit('action', $event)" />
    </div>
  </header>
</template>
