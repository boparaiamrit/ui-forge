<script setup lang="ts">
import type { OptionItem } from '@ui-forge/contracts';
import Checkbox from '../l1-atoms/Checkbox.vue';

const props = withDefaults(
  defineProps<{
    values: readonly string[];
    options: readonly OptionItem[];
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const emit = defineEmits<{ change: [values: string[]] }>();

function toggle(val: string, checked: boolean) {
  if (checked) {
    if (!props.values.includes(val)) emit('change', [...props.values, val]);
  } else {
    emit(
      'change',
      props.values.filter((item) => item !== val),
    );
  }
}
</script>

<template>
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
    <label
      v-for="opt in options"
      :key="opt.value"
      :for="`chk-${opt.value}`"
      :class="`flex items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors cursor-pointer ${values.includes(opt.value) ? 'border-primary/50 bg-primary/5 text-foreground' : 'border-border bg-surface text-foreground hover:bg-surface-muted/40'}`"
    >
      <Checkbox
        :id="`chk-${opt.value}`"
        :checked="values.includes(opt.value)"
        :disabled="disabled || opt.disabled"
        @checked-change="toggle(opt.value, $event)"
      />
      <span class="font-medium">{{ opt.label }}</span>
    </label>
  </div>
</template>
