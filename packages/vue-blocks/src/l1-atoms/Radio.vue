<script setup lang="ts">
withDefaults(
  defineProps<{
    value: string;
    checked: boolean;
    disabled?: boolean;
    name?: string;
    id?: string;
  }>(),
  { disabled: false },
);

const emit = defineEmits<{ select: [value: string] }>();
</script>

<template>
  <button
    :id="id"
    type="button"
    role="radio"
    :name="name"
    :aria-checked="checked"
    :disabled="disabled"
    :class="`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer ${checked ? 'border-primary bg-surface' : 'border-border bg-surface hover:border-primary/60'}`"
    @click="emit('select', value)"
  >
    <span v-if="checked" class="h-2 w-2 rounded-full bg-primary" />
  </button>
</template>
