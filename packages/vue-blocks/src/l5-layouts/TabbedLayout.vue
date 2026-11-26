<script setup lang="ts">
import type { PageTabSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';

defineProps<{
  tabs: readonly PageTabSpec[];
  activeTabId: string;
}>();

const emit = defineEmits<{ tabChange: [tabId: string] }>();
</script>

<template>
  <div class="space-y-5 min-w-0">
    <div role="tablist" class="flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-border">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="tab.id === activeTabId"
        :class="`inline-flex shrink-0 whitespace-nowrap items-center gap-2 border-b-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${tab.id === activeTabId ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`"
        @click="emit('tabChange', tab.id)"
      >
        <span>{{ tab.label }}</span>
        <Badge v-if="tab.badge" :tone="tab.id === activeTabId ? 'primary' : 'neutral'">{{ tab.badge }}</Badge>
      </button>
    </div>
    <div role="tabpanel" class="space-y-5">
      <slot />
    </div>
  </div>
</template>
