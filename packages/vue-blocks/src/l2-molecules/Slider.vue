<script setup lang="ts">
import { computed } from 'vue';
import Badge from '../l1-atoms/Badge.vue';

const props = withDefaults(
  defineProps<{ id?: string; value: number; min?: number; max?: number; step?: number; unit?: string; disabled?: boolean; ariaLabel?: string }>(),
  { min: 0, max: 100, step: 1, unit: '', disabled: false, ariaLabel: 'Slider value' },
);
const emit = defineEmits<{ change: [value: number] }>();
const numeric = computed(() => (Number.isFinite(props.value) ? props.value : props.min));
</script>

<template>
  <div :id="id" class="flex items-center gap-3 py-1">
    <input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="numeric"
      :disabled="disabled"
      :aria-label="ariaLabel"
      class="h-2 flex-1 cursor-pointer accent-primary disabled:opacity-50"
      @input="emit('change', Number(($event.target as HTMLInputElement).value))"
    />
    <Badge tone="neutral"><span class="tabular-nums">{{ numeric }}{{ unit }}</span></Badge>
  </div>
</template>
