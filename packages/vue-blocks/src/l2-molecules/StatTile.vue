<script setup lang="ts">
import CardSurface from '../l1-atoms/CardSurface.vue';
import Badge, { type BadgeTone } from '../l1-atoms/Badge.vue';

withDefaults(
  defineProps<{
    label: string;
    value: string;
    delta?: string;
    tone?: BadgeTone;
  }>(),
  { tone: 'neutral' },
);
</script>

<template>
  <CardSurface elevated class-name="flex flex-col justify-between gap-2">
    <span class="text-xs font-medium text-muted-foreground">{{ label }}</span>
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-2xl font-semibold tracking-tight text-foreground">{{ value }}</span>
      <Badge v-if="delta" :tone="tone">{{ delta }}</Badge>
    </div>
  </CardSurface>
</template>
