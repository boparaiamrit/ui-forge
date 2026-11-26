<script setup lang="ts">
import { snapGap, snapSpan, type LayoutAlign, type LayoutJustify } from '@ui-forge/contracts';

withDefaults(
  defineProps<{
    gap?: number;
    align?: LayoutAlign;
    justify?: LayoutJustify;
    wrap?: boolean;
    scrollOnPhones?: boolean;
    span?: number | 'full';
    className?: string;
  }>(),
  { gap: 4, wrap: false, scrollOnPhones: false, className: '' },
);
</script>

<template>
  <div
    data-slot="row"
    :data-gap="snapGap(gap)"
    :data-align="align"
    :data-justify="justify"
    :data-wrap="wrap || scrollOnPhones ? 'true' : undefined"
    :data-scroll-phone="scrollOnPhones ? 'true' : undefined"
    :data-span="snapSpan(span)"
    :class="className"
  >
    <slot />
  </div>
</template>
