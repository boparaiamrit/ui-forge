<script setup lang="ts">
import { resolveIconMarkup, type IconName } from '@ui-forge/contracts';

withDefaults(
  defineProps<{
    name: IconName | string;
    size?: number;
    className?: string;
    label?: string;
  }>(),
  { size: 16, className: '' },
);
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :class="`shrink-0 ${className}`"
    v-html="resolveIconMarkup(name)"
  />
</template>
