<script setup lang="ts">
withDefaults(
  defineProps<{
    checked: boolean;
    disabled?: boolean;
    id?: string;
    ariaLabel?: string;
  }>(),
  { disabled: false },
);

const emit = defineEmits<{ checkedChange: [checked: boolean] }>();
</script>

<template>
  <button
    :id="id"
    type="button"
    role="switch"
    :disabled="disabled"
    :aria-checked="checked"
    :aria-label="ariaLabel"
    :class="`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer ${
      checked ? 'bg-primary' : 'bg-border'
    }`"
    @click="emit('checkedChange', !checked)"
  >
    <span
      :class="`pointer-events-none block h-4 w-4 rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-0.5 rtl:-translate-x-0.5'
      }`"
    />
  </button>
</template>
