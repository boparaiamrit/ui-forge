<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  hasPermission,
  type RibbonTabSpec,
  type RoleProfile,
  type UiAction,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import DropdownMenu from '../l2-molecules/DropdownMenu.vue';
import ToggleGroup from '../l2-molecules/ToggleGroup.vue';

const props = withDefaults(
  defineProps<{
    id: string;
    tabs: readonly RibbonTabSpec[];
    state: Record<string, string | boolean | number>;
    role?: RoleProfile;
  }>(),
  { role: 'admin' },
);

const emit = defineEmits<{
  action: [action: UiAction];
  stateChange: [key: string, value: string | boolean | number];
}>();

const activeTabId = ref(props.tabs[0]?.id ?? '');
const activeTab = computed(() => props.tabs.find((t) => t.id === activeTabId.value) ?? props.tabs[0] ?? null);

function selectMenuItem(items: readonly { id: string; action: UiAction }[], selectedId: string) {
  const hit = items.find((i) => i.id === selectedId);
  if (hit) emit('action', hit.action);
}
</script>

<template>
  <section
    v-if="activeTab"
    data-slot="ribbon"
    :data-ribbon-id="id"
    aria-label="Command Ribbon"
    class="min-w-0 rounded-xl border border-border bg-surface shadow-xs"
  >
    <div role="tablist" aria-label="Ribbon tabs" class="flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-border bg-surface-muted/40 px-3 pt-1.5">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="tab.id === activeTab.id"
        :class="`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-t-md border-b-2 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          tab.id === activeTab.id
            ? 'border-primary bg-surface text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground'
        }`"
        @click="activeTabId = tab.id"
      >
        <span>{{ tab.label }}</span>
        <Badge v-if="tab.badge" :tone="tab.id === activeTab.id ? 'primary' : 'neutral'">{{ tab.badge }}</Badge>
      </button>
    </div>

    <div class="flex flex-nowrap sm:flex-wrap items-stretch gap-3 overflow-x-auto px-3 py-2.5">
      <div
        v-for="(grp, gIdx) in activeTab.groups"
        :key="grp.id"
        :data-ribbon-group="grp.id"
        :class="`flex shrink-0 flex-col justify-between gap-1.5 ${gIdx > 0 ? 'border-s border-border ps-3' : ''}`"
      >
        <div class="flex items-center gap-1.5">
          <template v-for="item in grp.items" :key="item.id">
            <Button
              v-if="item.kind === 'button'"
              size="sm"
              :hierarchy="item.hierarchy"
              :disabled="!hasPermission(item.permission, role)"
              @click="emit('action', item.action)"
            >
              <Icon v-if="!hasPermission(item.permission, role)" name="lock" :size="12" />
              <Icon v-else-if="item.icon" :name="item.icon" :size="13" />
              <span>{{ item.label }}</span>
              <Badge v-if="item.badge" tone="neutral">{{ item.badge }}</Badge>
            </Button>
            <ToggleGroup
              v-else-if="item.kind === 'toggle-group'"
              :aria-label="item.ariaLabel"
              :value="String(state[item.stateKey] ?? item.options[0]?.value ?? '')"
              :options="item.options"
              @change="emit('stateChange', item.stateKey, $event)"
            />
            <DropdownMenu
              v-else-if="item.kind === 'menu'"
              :trigger-label="item.label"
              :aria-label="item.label"
              align="start"
              :items="item.items.map((mi) => ({ id: mi.id, label: mi.label, destructive: mi.destructive }))"
              @select="selectMenuItem(item.items, $event)"
            />
            <Badge v-else :tone="item.tone">{{ item.text }}</Badge>
          </template>
        </div>
        <div class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{{ grp.label }}</div>
      </div>
    </div>
  </section>
</template>
