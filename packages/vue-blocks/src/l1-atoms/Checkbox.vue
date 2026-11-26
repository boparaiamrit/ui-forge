<script setup lang="ts">
import { ICON_PATHS } from '@ui-forge/contracts';

withDefaults(
  defineProps<{
    checked: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    id?: string;
    ariaLabel?: string;
  }>(),
  { indeterminate: false, disabled: false },
);

const emit = defineEmits<{ checkedChange: [checked: boolean] }>();
</script>

<template>
  <button
    :id="id"
    type="button"
    role="checkbox"
    :disabled="disabled"
    :aria-checked="indeterminate ? 'mixed' : checked"
    :aria-label="ariaLabel"
    :class="`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer ${
      checked || indeterminate ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface'
    }`"
    @click="emit('checkedChange', !checked)"
  >
    <svg
      v-if="checked || indeterminate"
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      v-html="indeterminate ? ICON_PATHS.minus : ICON_PATHS.check"
    />
  </button>
</template>
