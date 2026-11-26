<script setup lang="ts">
defineProps<{ keys: readonly string[] }>();
</script>

<template>
  <span data-slot="kbd" class="inline-flex items-center gap-0.5">
    <kbd
      v-for="k in keys"
      :key="k"
      class="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface-muted px-1 font-mono text-[10px] font-semibold text-muted-foreground shadow-2xs"
    >
      {{ k }}
    </kbd>
  </span>
</template>
