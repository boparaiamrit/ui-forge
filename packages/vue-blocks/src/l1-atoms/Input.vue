<script setup lang="ts">
withDefaults(
  defineProps<{
    value: string;
    type?: 'text' | 'email' | 'number' | 'password' | 'search';
    placeholder?: string;
    disabled?: boolean;
    invalid?: boolean;
    id?: string;
    ariaLabel?: string;
    dir?: 'ltr' | 'rtl' | 'auto';
    className?: string;
  }>(),
  {
    type: 'text',
    disabled: false,
    invalid: false,
    className: '',
  },
);

const emit = defineEmits<{
  change: [value: string];
  blur: [];
}>();
</script>

<template>
  <input
    :id="id"
    :type="type"
    :value="value"
    :dir="dir"
    :disabled="disabled"
    :placeholder="placeholder"
    :aria-label="ariaLabel"
    :aria-invalid="invalid || undefined"
    :class="`h-9 w-full rounded-md border bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 ${invalid ? 'border-destructive' : 'border-border'} ${className}`"
    @input="emit('change', ($event.target as HTMLInputElement).value)"
    @blur="emit('blur')"
  />
</template>
