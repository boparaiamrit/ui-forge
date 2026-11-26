<script setup lang="ts">
import Icon from '../l1-atoms/Icon.vue';

export interface ToggleGroupOption {
  value: string;
  label: string;
  icon?: string;
}

withDefaults(
  defineProps<{
    value: string;
    options: readonly ToggleGroupOption[];
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  { ariaLabel: 'Toggle group', disabled: false },
);

const emit = defineEmits<{ change: [value: string] }>();
</script>

<template>
  <div
    role="group"
    :aria-label="ariaLabel"
    data-slot="toggle-group"
    class="inline-flex items-center rounded-md border border-border bg-surface-muted/50 p-0.5"
  >
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      :aria-pressed="value === opt.value"
      :disabled="disabled"
      :class="`inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
        value === opt.value ? 'bg-surface text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'
      }`"
      @click="emit('change', opt.value)"
    >
      <Icon v-if="opt.icon" :name="opt.icon" :size="13" />
      <span>{{ opt.label }}</span>
    </button>
  </div>
</template>
