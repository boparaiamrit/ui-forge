<script setup lang="ts">
import { computed, ref } from 'vue';
import { foldLocalizedDigits } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    length?: number;
    disabled?: boolean;
  }>(),
  { length: 6, disabled: false },
);

const emit = defineEmits<{ change: [value: string] }>();
const inputsRef = ref<(HTMLInputElement | null)[]>([]);

const chars = computed(() => {
  const norm = foldLocalizedDigits(props.value).replace(/\D/g, '').slice(0, props.length);
  return Array.from({ length: props.length }, (_, i) => norm[i] ?? '');
});

function setRef(idx: number, el: unknown) {
  inputsRef.value[idx] = el as HTMLInputElement | null;
}

function updateAt(idx: number, raw: string) {
  const digits = foldLocalizedDigits(raw).replace(/\D/g, '');
  const next = [...chars.value];
  if (!digits) {
    next[idx] = '';
    emit('change', next.join(''));
    return;
  }
  for (let i = 0; i < digits.length && idx + i < props.length; i += 1) {
    next[idx + i] = digits[i]!;
  }
  emit('change', next.join(''));
  inputsRef.value[Math.min(props.length - 1, idx + digits.length)]?.focus();
}

function handleKeydown(idx: number, e: KeyboardEvent) {
  if (e.key === 'Backspace' && !chars.value[idx] && idx > 0) {
    inputsRef.value[idx - 1]?.focus();
  }
}
</script>

<template>
  <div :id="id" dir="ltr" class="inline-flex items-center gap-1.5" role="group" aria-label="One-time passcode">
    <input
      v-for="(ch, idx) in chars"
      :key="idx"
      :ref="(el) => setRef(idx, el)"
      type="text"
      inputmode="numeric"
      :maxlength="length"
      :disabled="disabled"
      :value="ch"
      :aria-label="`Digit ${idx + 1}`"
      class="h-10 w-9 rounded-md border border-border bg-surface text-center font-mono text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
      @input="updateAt(idx, ($event.target as HTMLInputElement).value)"
      @keydown="handleKeydown(idx, $event)"
    />
  </div>
</template>
