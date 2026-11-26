<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';

const props = withDefaults(
  defineProps<{
    hasMore: boolean;
    loading: boolean;
    minHeightPx?: number;
    maxHeightPx?: number;
    loadMoreLabel?: string;
    endLabel?: string;
  }>(),
  {
    minHeightPx: 220,
    maxHeightPx: 380,
    loadMoreLabel: 'Load more (cursor)',
    endLabel: 'All records loaded',
  },
);

const emit = defineEmits<{ loadMore: [] }>();
const sentinelRef = ref<HTMLDivElement | null>(null);
let obs: IntersectionObserver | null = null;

function setupObserver() {
  if (obs) { obs.disconnect(); obs = null; }
  const el = sentinelRef.value;
  if (!el || !props.hasMore || props.loading || typeof IntersectionObserver === 'undefined') return;
  obs = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) emit('loadMore');
    },
    { rootMargin: '80px' },
  );
  obs.observe(el);
}

onMounted(setupObserver);
watch(() => [props.hasMore, props.loading], setupObserver);
onBeforeUnmount(() => { if (obs) obs.disconnect(); });
</script>

<template>
  <div
    data-slot="infinite-scroll"
    :style="{ minHeight: `${minHeightPx}px`, maxHeight: `${maxHeightPx}px` }"
    class="hf-scroll-area overflow-y-auto rounded-lg border border-border bg-surface"
  >
    <div><slot /></div>
    <div ref="sentinelRef" class="flex flex-col items-center justify-center gap-2 border-t border-border/60 bg-surface-muted/30 px-3 py-2.5 text-xs">
      <div v-if="loading" class="w-full max-w-xs"><Skeleton variant="line" height="28px" /></div>
      <Button v-else-if="hasMore" size="sm" hierarchy="secondary" @click="emit('loadMore')">
        <Icon name="refresh" :size="12" />
        {{ loadMoreLabel }}
      </Button>
      <span v-else class="text-[11px] font-medium text-muted-foreground">{{ endLabel }}</span>
    </div>
  </div>
</template>
