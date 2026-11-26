<script setup lang="ts">
withDefaults(
  defineProps<{
    orientation?: 'horizontal' | 'vertical';
    className?: string;
  }>(),
  { orientation: 'horizontal', className: '' },
);
</script>

<template>
  <div
    role="separator"
    :aria-orientation="orientation"
    :class="`shrink-0 bg-border ${orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px'} ${className}`"
  />
</template>
