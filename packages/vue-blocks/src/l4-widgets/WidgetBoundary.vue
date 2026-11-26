<script setup lang="ts">
import { defineComponent, onBeforeUnmount, onErrorCaptured, onMounted, ref } from 'vue';
import type { ErrorPolicy, LoadingMode, SkeletonVariant } from '@ui-forge/contracts';
import Skeleton from '../l1-atoms/Skeleton.vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';

const props = withDefaults(
  defineProps<{
    widgetId: string;
    title?: string;
    loadingMode: LoadingMode;
    skeleton: SkeletonVariant;
    errorPolicy?: ErrorPolicy;
    allowFaultTest?: boolean;
  }>(),
  {
    errorPolicy: 'isolate',
    allowFaultTest: true,
  },
);

const sentinelRef = ref<HTMLDivElement | null>(null);
const isVisible = ref(props.loadingMode !== 'onVisible');
const simulatedCrash = ref(false);
const capturedError = ref<string | null>(null);
const retryKey = ref(0);
let observer: IntersectionObserver | null = null;

const FaultTrigger = defineComponent({
  name: 'FaultTrigger',
  setup() {
    if (props.widgetId.length >= 0) {
      throw new Error(`Simulated Vue render crash inside widget "${props.widgetId}".`);
    }
    return () => null;
  },
});

onMounted(() => {
  if (props.loadingMode !== 'onVisible' || isVisible.value) return;
  const el = sentinelRef.value;
  if (!el || typeof IntersectionObserver === 'undefined') {
    isVisible.value = true;
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        isVisible.value = true;
        observer?.disconnect();
      }
    },
    { rootMargin: '120px' },
  );
  observer.observe(el);
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

onErrorCaptured((err) => {
  capturedError.value = err instanceof Error ? err.message : String(err);
  return false;
});

function retry() {
  capturedError.value = null;
  simulatedCrash.value = false;
  retryKey.value += 1;
}
</script>

<template>
  <div ref="sentinelRef" :data-widget-id="widgetId" :data-loading-mode="loadingMode" class="space-y-1.5">
    <div v-if="allowFaultTest" class="flex items-center justify-end gap-2 px-0.5">
      <Badge tone="neutral">L4 · {{ loadingMode }}</Badge>
      <Button
        size="sm"
        hierarchy="destructive"
        class-name="h-6 px-2 text-[11px]"
        @click="simulatedCrash = true"
      >
        <Icon name="flame" :size="12" />
        Simulate Crash
      </Button>
    </div>

    <template v-if="capturedError !== null">
      <ErrorCard
        v-if="errorPolicy === 'isolate'"
        :title="title ? `${title} failed to render` : 'Widget error'"
        :message="capturedError"
        :widget-id="widgetId"
        @retry="retry"
      />
    </template>
    <Skeleton v-else-if="!isVisible" :variant="skeleton" />
    <Suspense v-else :key="retryKey">
      <template #default>
        <FaultTrigger v-if="simulatedCrash" />
        <slot v-else />
      </template>
      <template #fallback>
        <Skeleton :variant="skeleton" />
      </template>
    </Suspense>
  </div>
</template>
