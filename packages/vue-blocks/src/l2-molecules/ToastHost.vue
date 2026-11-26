<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { subscribeToasts, type ToastMessage } from '@ui-forge/contracts';
import Icon from '../l1-atoms/Icon.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';

const items = ref<ToastMessage[]>([]);
let unsub: (() => void) | null = null;

onMounted(() => {
  unsub = subscribeToasts((msg) => {
    items.value = [...items.value.slice(-3), msg];
    setTimeout(() => {
      items.value = items.value.filter((t) => t.id !== msg.id);
    }, 4500);
  });
});

onBeforeUnmount(() => {
  unsub?.();
});

function dismiss(id: string) {
  items.value = items.value.filter((t) => t.id !== id);
}
</script>

<template>
  <div v-if="items.length > 0" aria-live="polite" class="fixed bottom-4 end-4 z-50 flex w-80 flex-col gap-2">
    <CardSurface
      v-for="item in items"
      :key="item.id"
      elevated
      class-name="flex items-start justify-between gap-2 p-3 shadow-lg"
    >
      <div class="space-y-0.5 min-w-0">
        <div class="flex items-center gap-1.5">
          <Badge :tone="item.tone === 'info' ? 'primary' : item.tone">{{ item.tone }}</Badge>
          <span class="truncate text-xs font-semibold text-foreground">{{ item.title }}</span>
        </div>
        <p v-if="item.description" class="text-[11px] text-muted-foreground">{{ item.description }}</p>
      </div>
      <Button
        size="sm"
        hierarchy="tertiary"
        aria-label="Dismiss notification"
        class-name="h-6 w-6 px-0"
        @click="dismiss(item.id)"
      >
        <Icon name="x" :size="12" />
      </Button>
    </CardSurface>
  </div>
</template>
