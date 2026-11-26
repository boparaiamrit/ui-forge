<script setup lang="ts">
import Label from '../l1-atoms/Label.vue';

withDefaults(
  defineProps<{
    id: string;
    label: string;
    required?: boolean;
    helpText?: string;
    error?: string;
  }>(),
  { required: false },
);
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <Label :html-for="id" :required="required">{{ label }}</Label>
    <slot />
    <p v-if="error" class="text-xs text-destructive" role="alert">{{ error }}</p>
    <p v-else-if="helpText" class="text-xs text-muted-foreground">{{ helpText }}</p>
  </div>
</template>
