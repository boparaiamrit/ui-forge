<script setup lang="ts">
import { computed } from 'vue';
import { lookupCountry, UNKNOWN_FLAG_SVG } from '@ui-forge/contracts';

export type FlagShape = 'rect' | 'square' | 'round';
export type FlagSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const props = withDefaults(
  defineProps<{
    code: string;
    shape?: FlagShape;
    size?: FlagSize;
    decorative?: boolean;
    label?: string;
  }>(),
  { shape: 'rect', size: 'sm', decorative: false },
);

const WIDTH_PX: Record<FlagSize, number> = { xs: 20, sm: 24, md: 32, lg: 40, xl: 48 };
const country = computed(() => lookupCountry(props.code));
const dims = computed(() => {
  const w = WIDTH_PX[props.size];
  return { width: `${w}px`, height: `${props.shape === 'rect' ? Math.round(w * 0.75) : w}px` };
});
const accessibleName = computed(() => props.label ?? country.value?.name ?? `Unknown flag (${props.code})`);
</script>

<template>
  <span
    data-slot="flag"
    :data-country="country?.code ?? 'UNKNOWN'"
    :data-state="country ? 'known' : 'unknown'"
    :class="`inline-flex shrink-0 overflow-hidden border border-border/70 ${shape === 'round' ? 'rounded-full' : 'rounded-[3px]'}`"
    :style="dims"
  >
    <svg
      viewBox="0 0 640 480"
      preserveAspectRatio="xMidYMid slice"
      class="h-full w-full"
      :role="decorative ? undefined : 'img'"
      :aria-hidden="decorative || undefined"
      :aria-label="decorative ? undefined : accessibleName"
      v-html="country ? country.svgInner : UNKNOWN_FLAG_SVG"
    />
  </span>
</template>
