<script setup lang="ts">
import { snapGap, snapSpan, type LayoutAlign } from '@ui-forge/contracts';

withDefaults(
  defineProps<{
    gap?: number;
    align?: LayoutAlign;
    span?: number | 'full';
    className?: string;
  }>(),
  { gap: 4, className: '' },
);
</script>

<template>
  <div
    data-slot="stack"
    :data-gap="snapGap(gap)"
    :data-align="align"
    :data-span="snapSpan(span)"
    :class="className"
  >
    <slot />
  </div>
</template>
