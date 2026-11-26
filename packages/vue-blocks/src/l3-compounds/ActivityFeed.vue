<script setup lang="ts">
import type { ActivityFeedItem } from '@ui-forge/contracts';
import Avatar from '../l1-atoms/Avatar.vue';
import Badge, { type BadgeTone } from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Flag from '../l1-atoms/Flag.vue';
import Icon from '../l1-atoms/Icon.vue';
import UserText from '../l1-atoms/UserText.vue';
import EmptyState from '../l2-molecules/EmptyState.vue';

withDefaults(
  defineProps<{
    items: readonly ActivityFeedItem[];
    busyId?: string | null;
    emptyTitle?: string;
    canAck?: boolean;
  }>(),
  { busyId: null, emptyTitle: 'No matching security activity', canAck: true },
);

const emit = defineEmits<{ acknowledge: [item: ActivityFeedItem] }>();

function severityTone(sev: ActivityFeedItem['severity']): BadgeTone {
  if (sev === 'critical') return 'danger';
  if (sev === 'high') return 'warn';
  if (sev === 'medium') return 'primary';
  if (sev === 'low') return 'good';
  return 'neutral';
}
</script>

<template>
  <div v-if="items.length === 0" class="flex min-h-[240px] items-center justify-center p-4">
    <EmptyState :title="emptyTitle" description="Adjust severity or protocol filters in the ribbon above." />
  </div>
  <div v-else data-slot="activity-feed" class="min-h-[240px] divide-y divide-border rounded-lg border border-border bg-surface">
    <article
      v-for="item in items"
      :key="item.id"
      :data-feed-row="item.id"
      class="flex flex-wrap items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/35"
    >
      <div class="flex items-start gap-3 min-w-0 flex-1">
        <Avatar :name="item.actor" size="sm" />
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <UserText :text="item.actor" class-name="text-xs font-semibold text-foreground" />
            <Flag v-if="item.countryCode" :code="item.countryCode" size="xs" decorative />
            <Badge :tone="severityTone(item.severity)">{{ item.severity }}</Badge>
            <Badge v-if="item.protocol" tone="neutral">{{ item.protocol }}</Badge>
          </div>
          <p class="text-xs font-medium text-foreground leading-snug">{{ item.summary }}</p>
          <p v-if="item.detail" class="text-[11px] text-muted-foreground">{{ item.detail }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <span class="text-[11px] tabular-nums text-muted-foreground">{{ item.timestamp }}</span>
        <template v-if="canAck">
          <Badge v-if="item.acknowledged" tone="good">
            <Icon name="check" :size="11" class-name="me-1" />
            Acked
          </Badge>
          <Button v-else size="sm" hierarchy="secondary" :loading="busyId === item.id" @click="emit('acknowledge', item)">
            Acknowledge
          </Button>
        </template>
      </div>
    </article>
  </div>
</template>
