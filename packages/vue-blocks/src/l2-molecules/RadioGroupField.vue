<script setup lang="ts">
import type { OptionItem } from '@ui-forge/contracts';
import Radio from '../l1-atoms/Radio.vue';

withDefaults(
  defineProps<{
    name: string;
    value: string;
    options: readonly OptionItem[];
    orientation?: 'horizontal' | 'cards';
    disabled?: boolean;
  }>(),
  {
    orientation: 'cards',
    disabled: false,
  },
);

const emit = defineEmits<{ change: [value: string] }>();
</script>

<template>
  <div
    role="radiogroup"
    :class="orientation === 'horizontal' ? 'flex flex-wrap items-center gap-2' : 'grid grid-cols-1 gap-2 sm:grid-cols-2'"
  >
    <template v-if="orientation === 'horizontal'">
      <button
        v-for="opt in options"
        :key="opt.value"
        type="button"
        role="radio"
        :aria-checked="opt.value === value"
        :disabled="disabled || opt.disabled"
        :class="`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${opt.value === value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-muted-foreground hover:text-foreground'}`"
        @click="emit('change', opt.value)"
      >
        <span :class="`h-2 w-2 rounded-full ${opt.value === value ? 'bg-primary' : 'bg-border'}`" />
        {{ opt.label }}
      </button>
    </template>
    <template v-else>
      <div
        v-for="opt in options"
        :key="opt.value"
        :class="`flex items-start gap-2.5 rounded-lg border p-3 transition-colors cursor-pointer ${opt.value === value ? 'border-primary bg-primary/5' : 'border-border bg-surface hover:bg-surface-muted/40'}`"
        @click="!disabled && !opt.disabled && emit('change', opt.value)"
      >
        <div class="mt-0.5">
          <Radio
            :name="name"
            :value="opt.value"
            :checked="opt.value === value"
            :disabled="disabled || opt.disabled"
            @select="emit('change', $event)"
          />
        </div>
        <div class="min-w-0">
          <div class="text-xs font-medium text-foreground">{{ opt.label }}</div>
          <div v-if="opt.description" class="text-[11px] text-muted-foreground">
            {{ opt.description }}
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
