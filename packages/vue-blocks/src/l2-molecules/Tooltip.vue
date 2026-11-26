<script setup lang="ts">
import { ref } from 'vue';

withDefaults(defineProps<{ content: string; side?: 'top' | 'bottom' | 'left' | 'right' }>(), { side: 'top' });
const open = ref(false);

const POS_CLASS = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-1.5',
  left: 'right-full top-1/2 -translate-y-1/2 me-1.5',
  right: 'left-full top-1/2 -translate-y-1/2 ms-1.5',
};
</script>

<template>
  <span class="relative inline-flex" @mouseenter="open = true" @mouseleave="open = false" @focusin="open = true" @focusout="open = false">
    <slot />
    <span v-if="open" role="tooltip" :class="`pointer-events-none absolute z-50 whitespace-nowrap rounded-md border border-border bg-foreground px-2.5 py-1 text-[11px] font-medium text-background shadow-md ${POS_CLASS[side]}`">
      {{ content }}
    </span>
  </span>
</template>
