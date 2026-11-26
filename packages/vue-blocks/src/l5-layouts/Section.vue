<script setup lang="ts">
import { ref } from 'vue';
import { snapGap, snapSpan } from '@ui-forge/contracts';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    bordered?: boolean;
    collapsible?: boolean;
    defaultOpen?: boolean;
    gap?: number;
    span?: number | 'full';
    className?: string;
  }>(),
  { bordered: false, collapsible: false, defaultOpen: true, gap: 4, className: '' },
);

const open = ref(props.defaultOpen);
</script>

<template>
  <section
    data-slot="section"
    :data-span="snapSpan(span)"
    :class="`min-w-0 ${bordered ? 'rounded-xl border border-border bg-surface/60 p-4' : ''} ${className}`"
  >
    <div v-if="title || description" class="mb-3 flex items-start justify-between gap-2">
      <div class="space-y-0.5">
        <h2 v-if="title" class="text-sm font-semibold tracking-tight text-foreground">{{ title }}</h2>
        <p v-if="description" class="text-xs text-muted-foreground">{{ description }}</p>
      </div>
      <button
        v-if="collapsible"
        type="button"
        :aria-expanded="open"
        :aria-label="open ? `Collapse ${title ?? 'section'}` : `Expand ${title ?? 'section'}`"
        class="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted cursor-pointer"
        @click="open = !open"
      >
        <Icon name="chevron-down" :size="14" :class-name="`transition-transform ${open ? 'rotate-180' : ''}`" />
      </button>
    </div>
    <div v-if="!collapsible || open" data-slot="stack" :data-gap="snapGap(gap)">
      <slot />
    </div>
  </section>
</template>
