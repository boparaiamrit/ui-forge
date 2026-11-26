<script setup lang="ts">
withDefaults(
  defineProps<{
    padded?: boolean;
    elevated?: boolean;
    className?: string;
  }>(),
  {
    padded: true,
    elevated: false,
    className: '',
  },
);
</script>

<template>
  <section
    :class="`rounded-lg border border-border bg-surface text-foreground ${padded ? 'p-4' : ''} ${elevated ? 'shadow-sm' : ''} ${className}`"
  >
    <slot />
  </section>
</template>
