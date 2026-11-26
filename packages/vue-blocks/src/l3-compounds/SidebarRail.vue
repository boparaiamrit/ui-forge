<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import type { AppSpec } from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import Badge from '../l1-atoms/Badge.vue';
import Icon from '../l1-atoms/Icon.vue';
import Separator from '../l1-atoms/Separator.vue';
import Combobox from '../l2-molecules/Combobox.vue';

const props = withDefaults(
  defineProps<{
    brandName: string;
    groups: AppSpec['sidebar'];
    workspaces: AppSpec['workspaces'];
    activeWorkspaceId: string;
    activeRoute: string;
    collapsed: boolean;
    mobileOpen?: boolean;
  }>(),
  { mobileOpen: false },
);

const emit = defineEmits<{
  navigate: [to: string];
  toggleCollapse: [];
  closeMobile: [];
  workspaceChange: [workspaceId: string];
}>();

const workspaceOptions = computed(() =>
  props.workspaces.map((w) => ({ value: w.id, label: w.name, badge: w.domain })),
);

function isActive(to: string): boolean {
  return props.activeRoute === to || props.activeRoute.startsWith(`${to}/`);
}

function navIconName(name: string): string {
  if (name === 'layout-dashboard') return 'layout';
  if (name === 'shield-alert') return 'shield';
  if (name === 'users') return 'users';
  return 'activity';
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('closeMobile');
}

watch(
  () => props.mobileOpen,
  (open) => {
    if (open) window.addEventListener('keydown', onKey);
    else window.removeEventListener('keydown', onKey);
  },
  { immediate: true },
);
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <aside
    :class="`hidden md:flex h-dvh shrink-0 flex-col border-e border-border bg-surface transition-[width] duration-200 ${collapsed ? 'w-16' : 'w-64'}`"
  >
    <div class="flex h-14 items-center justify-between gap-2 px-3">
      <div class="flex items-center gap-2 min-w-0">
        <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon name="shield-check" :size="16" />
        </div>
        <span v-if="!collapsed" class="truncate text-sm font-semibold tracking-tight text-foreground">{{ brandName }}</span>
      </div>
      <Button size="sm" hierarchy="tertiary" :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" class-name="h-7 w-7 px-0" @click="emit('toggleCollapse')">
        <Icon :name="collapsed ? 'panel-left-open' : 'panel-left-close'" :size="16" />
      </Button>
    </div>

    <Separator />

    <div v-if="!collapsed" class="p-3">
      <Combobox aria-label="Active Workspace" :clearable="false" :value="activeWorkspaceId" :options="workspaceOptions" @change="emit('workspaceChange', $event)" />
    </div>

    <nav class="flex-1 overflow-y-auto px-2 py-2 space-y-4">
      <div v-for="group in groups" :key="group.id" class="space-y-1">
        <div v-if="!collapsed" class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{{ group.label }}</div>
        <button
          v-for="item in group.items"
          :key="item.id"
          type="button"
          :title="item.label"
          :class="`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${isActive(item.to) ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground'}`"
          @click="emit('navigate', item.to)"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            <Icon :name="navIconName(item.icon)" :size="16" />
            <span v-if="!collapsed" class="truncate">{{ item.label }}</span>
          </span>
          <Badge v-if="!collapsed && item.badge" tone="primary">{{ item.badge }}</Badge>
        </button>
      </div>
    </nav>
  </aside>

  <div v-if="mobileOpen" class="fixed inset-0 z-50 md:hidden">
    <div class="fixed inset-0 bg-black/50 backdrop-blur-[1px]" aria-hidden="true" @click="emit('closeMobile')" />
    <aside role="dialog" aria-modal="true" aria-label="Mobile Navigation" class="fixed inset-y-0 start-0 z-50 flex h-dvh w-64 max-w-[82vw] flex-col border-e border-border bg-surface shadow-2xl">
      <div class="flex h-14 items-center justify-between gap-2 px-3">
        <div class="flex items-center gap-2 min-w-0">
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon name="shield-check" :size="16" />
          </div>
          <span class="truncate text-sm font-semibold tracking-tight text-foreground">{{ brandName }}</span>
        </div>
        <Button size="sm" hierarchy="tertiary" aria-label="Close navigation" class-name="h-7 w-7 px-0" @click="emit('closeMobile')">
          <Icon name="x" :size="16" />
        </Button>
      </div>
      <Separator />
      <div class="p-3">
        <Combobox aria-label="Active Workspace Mobile" :clearable="false" :value="activeWorkspaceId" :options="workspaceOptions" @change="emit('workspaceChange', $event)" />
      </div>
      <nav class="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        <div v-for="group in groups" :key="group.id" class="space-y-1">
          <div class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{{ group.label }}</div>
          <button
            v-for="item in group.items"
            :key="item.id"
            type="button"
            :title="item.label"
            :class="`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${isActive(item.to) ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground'}`"
            @click="emit('navigate', item.to)"
          >
            <span class="flex items-center gap-2.5 min-w-0">
              <Icon :name="navIconName(item.icon)" :size="16" />
              <span class="truncate">{{ item.label }}</span>
            </span>
            <Badge v-if="item.badge" tone="primary">{{ item.badge }}</Badge>
          </button>
        </div>
      </nav>
    </aside>
  </div>
</template>
