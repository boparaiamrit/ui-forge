<script setup lang="ts">
import { ref } from 'vue';
import Badge from '../l1-atoms/Badge.vue';
import Icon from '../l1-atoms/Icon.vue';

export interface AccordionItemSpec { id: string; title: string; badge?: string; content: string }
const props = defineProps<{ items: readonly AccordionItemSpec[]; defaultOpenId?: string }>();
const openId = ref<string | null>(props.defaultOpenId ?? props.items[0]?.id ?? null);
</script>

<template>
  <div class="divide-y divide-border rounded-lg border border-border bg-surface">
    <div v-for="item in props.items" :key="item.id">
      <button type="button" :aria-expanded="openId === item.id" class="flex w-full items-center justify-between gap-2 px-4 py-3 text-start text-xs font-semibold text-foreground hover:bg-surface-muted/40 cursor-pointer" @click="openId = openId === item.id ? null : item.id">
        <span class="inline-flex items-center gap-2">
          {{ item.title }}
          <Badge v-if="item.badge" tone="neutral">{{ item.badge }}</Badge>
        </span>
        <Icon name="chevron-down" :size="14" :class-name="`text-muted-foreground transition-transform ${openId === item.id ? 'rotate-180' : ''}`" />
      </button>
      <div v-if="openId === item.id" class="px-4 pb-3 text-xs leading-relaxed text-muted-foreground">{{ item.content }}</div>
    </div>
  </div>
</template>
