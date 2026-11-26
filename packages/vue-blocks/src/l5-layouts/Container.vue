<script setup lang="ts">
import { snapSpan, type ContainerSize } from '@ui-forge/contracts';

withDefaults(
  defineProps<{
    size?: ContainerSize;
    span?: number | 'full';
    className?: string;
  }>(),
  { size: 'lg', className: '' },
);
</script>

<template>
  <div data-slot="container" :data-size="size" :data-span="snapSpan(span)" :class="className">
    <slot />
  </div>
</template>
