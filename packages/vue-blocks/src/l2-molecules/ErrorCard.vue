<script setup lang="ts">
import Icon from '../l1-atoms/Icon.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Button from '../l1-atoms/Button.vue';
import Badge from '../l1-atoms/Badge.vue';

withDefaults(
  defineProps<{
    title: string;
    message: string;
    widgetId?: string;
    retryLabel?: string;
    showRetry?: boolean;
  }>(),
  {
    retryLabel: 'Retry Widget',
    showRetry: true,
  },
);

const emit = defineEmits<{ retry: [] }>();
</script>

<template>
  <CardSurface class-name="border-destructive/40 bg-destructive/5">
    <div class="flex items-start justify-between gap-4">
      <div class="flex items-start gap-3">
        <div class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-destructive/15 text-destructive">
          <Icon name="alert-triangle" :size="16" />
        </div>
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <h4 class="text-sm font-semibold text-foreground">{{ title }}</h4>
            <Badge v-if="widgetId" tone="danger">Isolated: {{ widgetId }}</Badge>
          </div>
          <p class="text-xs text-muted-foreground">{{ message }}</p>
          <p class="text-[11px] text-muted-foreground">
            Sibling widgets and navigation remain unaffected by this widget failure.
          </p>
        </div>
      </div>
      <Button v-if="showRetry" hierarchy="secondary" size="sm" @click="emit('retry')">
        <Icon name="rotate-ccw" :size="14" />
        {{ retryLabel }}
      </Button>
    </div>
  </CardSurface>
</template>
