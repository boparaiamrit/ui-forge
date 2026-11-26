<script setup lang="ts">
import Badge, { type BadgeTone } from '../l1-atoms/Badge.vue';

export interface TimelineEventSpec {
  id: string;
  title: string;
  timestamp: string;
  description?: string;
  tone?: BadgeTone;
  actor?: string;
}

defineProps<{ events: readonly TimelineEventSpec[] }>();

const DOT_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-muted-foreground',
  primary: 'bg-primary',
  good: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-destructive',
};
</script>

<template>
  <ol data-slot="timeline" class="relative space-y-4 border-s border-border ps-4">
    <li v-for="ev in events" :key="ev.id" class="relative">
      <span :class="`absolute -start-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface ${DOT_MAP[ev.tone ?? 'primary']}`" />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-semibold text-foreground">{{ ev.title }}</span>
        <div class="flex items-center gap-1.5">
          <Badge v-if="ev.actor" tone="neutral">{{ ev.actor }}</Badge>
          <span class="text-[11px] tabular-nums text-muted-foreground">{{ ev.timestamp }}</span>
        </div>
      </div>
      <p v-if="ev.description" class="mt-0.5 text-xs text-muted-foreground">{{ ev.description }}</p>
    </li>
  </ol>
</template>
