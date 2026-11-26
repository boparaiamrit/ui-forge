<script setup lang="ts">
import type { SkeletonVariant } from '@ui-forge/contracts';

withDefaults(
  defineProps<{
    variant?: SkeletonVariant | 'line';
    height?: string;
    width?: string;
    className?: string;
  }>(),
  {
    variant: 'line',
    height: '1rem',
    width: '100%',
    className: '',
  },
);
</script>

<template>
  <div v-if="variant === 'kpi-row'" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
    <div v-for="n in 4" :key="n" class="rounded-lg border border-border bg-surface p-4 space-y-3">
      <div class="hf-skeleton h-3.5 w-24" />
      <div class="hf-skeleton h-7 w-20" />
      <div class="hf-skeleton h-3 w-16" />
    </div>
  </div>
  <div v-else-if="variant === 'chart'" class="rounded-lg border border-border bg-surface p-5 space-y-4" aria-busy="true">
    <div class="hf-skeleton h-4 w-48" />
    <div class="hf-skeleton h-56 w-full" />
  </div>
  <div v-else-if="variant === 'table'" class="rounded-lg border border-border bg-surface p-4 space-y-3" aria-busy="true">
    <div class="flex justify-between gap-3">
      <div class="hf-skeleton h-9 w-64" />
      <div class="hf-skeleton h-9 w-32" />
    </div>
    <div v-for="n in 5" :key="n" class="hf-skeleton h-10 w-full" />
  </div>
  <div v-else-if="variant === 'wizard'" class="rounded-lg border border-border bg-surface p-5 space-y-4" aria-busy="true">
    <div class="flex gap-3">
      <div class="hf-skeleton h-7 w-28" />
      <div class="hf-skeleton h-7 w-28" />
    </div>
    <div class="hf-skeleton h-9 w-full" />
    <div class="hf-skeleton h-9 w-full" />
  </div>
  <div v-else-if="variant === 'editor'" class="rounded-lg border border-border bg-surface p-4 space-y-3" aria-busy="true">
    <div class="hf-skeleton h-10 w-full" />
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="hf-skeleton h-64 w-full" />
      <div class="hf-skeleton h-64 w-full" />
    </div>
  </div>
  <div v-else-if="variant === 'gallery' || variant === 'kanban' || variant === 'telemetry' || variant === 'media-tools'" class="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-busy="true">
    <div v-for="n in 3" :key="n" class="rounded-lg border border-border bg-surface p-4 space-y-3">
      <div class="hf-skeleton h-28 w-full" />
      <div class="hf-skeleton h-4 w-3/4" />
      <div class="hf-skeleton h-3 w-1/2" />
    </div>
  </div>
  <div v-else-if="variant === 'flow' || variant === 'geo-map' || variant === 'org-chart' || variant === 'ai-chat' || variant === 'voice-console' || variant === 'ui-node'" class="rounded-lg border border-border bg-surface p-5 space-y-3" aria-busy="true">
    <div class="hf-skeleton h-4 w-44" />
    <div class="hf-skeleton h-64 w-full" />
  </div>
  <div v-else-if="variant === 'form' || variant === 'detail' || variant === 'rule-builder' || variant === 'card'" class="rounded-lg border border-border bg-surface p-5 space-y-4" aria-busy="true">
    <div v-for="n in 4" :key="n" class="space-y-2">
      <div class="hf-skeleton h-3.5 w-28" />
      <div class="hf-skeleton h-9 w-full" />
    </div>
  </div>
  <div v-else :class="`hf-skeleton ${className}`" :style="{ height, width }" aria-busy="true" />
</template>
