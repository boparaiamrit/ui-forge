<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string;
    width?: 'md' | 'lg' | 'xl';
  }>(),
  { width: 'lg' },
);

const emit = defineEmits<{ close: [] }>();
let prevFocus: HTMLElement | null = null;

const WIDTH_CLASS = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close');
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      window.addEventListener('keydown', onKey);
    } else {
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus();
      prevFocus = null;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50">
      <div class="fixed inset-0 bg-black/50 backdrop-blur-[1px]" @click="emit('close')" />
      <div
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        :class="`fixed inset-y-0 end-0 z-50 flex h-dvh w-full flex-col border-s border-border bg-background shadow-2xl ${WIDTH_CLASS[width]}`"
      >
        <div class="flex items-start justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6 py-3.5 sm:py-4">
          <div class="space-y-1 min-w-0">
            <h2 class="text-base font-semibold text-foreground truncate">{{ title }}</h2>
            <p v-if="description" class="text-xs text-muted-foreground">{{ description }}</p>
          </div>
          <Button size="sm" hierarchy="tertiary" aria-label="Close drawer" @click="emit('close')">
            <Icon name="x" :size="16" />
          </Button>
        </div>
        <div class="flex-1 overflow-y-auto p-4 sm:p-6">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
