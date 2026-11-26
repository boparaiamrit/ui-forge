<script setup lang="ts">
import { computed } from 'vue';
import { normalizeGridRatio, snapFitRem, snapGap, snapSpan } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    cols?: number;
    fit?: number;
    ratio?: readonly number[];
    gap?: number;
    span?: number | 'full';
    className?: string;
  }>(),
  { gap: 4, className: '' },
);

const gridAttrs = computed(() => {
  const attrs: Record<string, string | undefined> = {
    'data-slot': 'grid',
    'data-gap': snapGap(props.gap),
    'data-span': snapSpan(props.span),
  };
  if (props.ratio && props.ratio.length >= 2) {
    const parts = normalizeGridRatio(props.ratio);
    attrs['data-ratio'] = String(parts.length);
    parts.forEach((part, idx) => {
      attrs[`data-c${idx + 1}`] = String(part);
    });
  } else if (props.fit !== undefined) {
    attrs['data-fit'] = snapFitRem(props.fit);
  } else {
    attrs['data-cols'] = String(Math.max(1, Math.min(12, Math.round(props.cols ?? 1))));
  }
  return attrs;
});
</script>

<template>
  <div v-bind="gridAttrs" :class="className">
    <slot />
  </div>
</template>
