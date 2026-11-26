<script setup lang="ts">
import { computed } from 'vue';
import type { ButtonHierarchy } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    hierarchy?: ButtonHierarchy;
    size?: 'sm' | 'md';
    disabled?: boolean;
    loading?: boolean;
    type?: 'button' | 'submit' | 'reset';
    ariaLabel?: string;
    className?: string;
  }>(),
  {
    hierarchy: 'secondary',
    size: 'md',
    disabled: false,
    loading: false,
    type: 'button',
    className: '',
  },
);

const emit = defineEmits<{ click: [e: MouseEvent] }>();

const HIERARCHY_CLASSES: Record<ButtonHierarchy, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90 border border-transparent shadow-xs',
  secondary: 'bg-surface text-foreground hover:bg-surface-muted border border-border',
  tertiary: 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-surface-muted border border-transparent',
  destructive: 'bg-transparent text-destructive hover:bg-destructive/10 border border-transparent',
};

const sizeClass = computed(() => (props.size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-sm'));
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :aria-label="ariaLabel"
    :class="`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${sizeClass} ${HIERARCHY_CLASSES[hierarchy]} ${className}`"
    @click="emit('click', $event)"
  >
    <span
      v-if="loading"
      class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
    <slot />
  </button>
</template>
