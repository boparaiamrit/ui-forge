<script setup lang="ts">
withDefaults(
  defineProps<{
    htmlFor?: string;
    required?: boolean;
  }>(),
  { required: false },
);
</script>

<template>
  <label :for="htmlFor" class="text-xs font-medium text-foreground">
    <slot />
    <span v-if="required" class="ms-0.5 text-destructive" aria-hidden="true">*</span>
  </label>
</template>
