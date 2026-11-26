<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    name: string;
    src?: string;
    size?: 'sm' | 'md' | 'lg';
    tone?: 'primary' | 'neutral' | 'good';
  }>(),
  { size: 'md', tone: 'primary' },
);

const imgFailed = ref(false);

const SIZE_MAP = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

const TONE_MAP = {
  primary: 'bg-primary/15 text-primary border-primary/25',
  neutral: 'bg-surface-muted text-foreground border-border',
  good: 'bg-success/15 text-success border-success/25',
};

const initials = computed(() => {
  const parts = props.name
    .trim()
    .split(/\s+/)
    .map((p) => p.replace(/^[^a-zA-Z0-9\u0600-\u06FF\u0900-\u097F]+/, ''))
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
});
</script>

<template>
  <span
    :title="name"
    :aria-label="name"
    :class="`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold select-none ${SIZE_MAP[size]} ${TONE_MAP[tone]}`"
  >
    <img v-if="src && !imgFailed" :src="src" :alt="name" class="h-full w-full object-cover" @error="imgFailed = true" />
    <template v-else>{{ initials }}</template>
  </span>
</template>
