<script setup lang="ts">
withDefaults(
  defineProps<{
    id?: string;
    value: string;
    placeholder?: string;
    rows?: number;
    disabled?: boolean;
    invalid?: boolean;
    mono?: boolean;
    ariaLabel?: string;
    className?: string;
  }>(),
  {
    rows: 3,
    disabled: false,
    invalid: false,
    mono: false,
    className: '',
  },
);

const emit = defineEmits<{ change: [value: string]; blur: [] }>();
</script>

<template>
  <textarea
    :id="id"
    :value="value"
    :rows="rows"
    :disabled="disabled"
    :placeholder="placeholder"
    :aria-label="ariaLabel"
    :aria-invalid="invalid || undefined"
    :class="`w-full rounded-md border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 ${
      invalid ? 'border-destructive' : 'border-border'
    } ${mono ? 'font-mono text-xs leading-relaxed' : ''} ${className}`"
    @input="emit('change', ($event.target as HTMLTextAreaElement).value)"
    @blur="emit('blur')"
  />
</template>
