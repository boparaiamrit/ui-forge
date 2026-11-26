<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{ open: boolean; title: string; description?: string; width?: 'sm' | 'md' | 'lg' | 'xl' }>(),
  { width: 'md' },
);
const emit = defineEmits<{ close: [] }>();
const WIDTH_MAP = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
let prevFocus: HTMLElement | null = null;

function onKey(e: KeyboardEvent) { if (props.open && e.key === 'Escape') emit('close'); }

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.addEventListener('keydown', onKey);
    } else {
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus();
      prevFocus = null;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" aria-hidden="true" @click="emit('close')" />
      <div role="dialog" aria-modal="true" :aria-label="title" :class="`relative z-10 flex max-h-[90dvh] w-full flex-col rounded-xl border border-border bg-surface shadow-2xl ${WIDTH_MAP[width]}`">
        <div class="flex items-start justify-between gap-4 border-b border-border px-4 sm:px-5 py-3.5 sm:py-4">
          <div class="space-y-0.5 min-w-0">
            <h2 class="text-sm font-semibold text-foreground truncate">{{ title }}</h2>
            <p v-if="description" class="text-xs text-muted-foreground">{{ description }}</p>
          </div>
          <Button size="sm" hierarchy="tertiary" aria-label="Close dialog" @click="emit('close')">
            <Icon name="x" :size="16" />
          </Button>
        </div>
        <div class="flex-1 overflow-y-auto px-4 sm:px-5 py-3.5 sm:py-4"><slot /></div>
        <div v-if="$slots.footer" class="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 sm:px-5 py-3"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>
</template>
