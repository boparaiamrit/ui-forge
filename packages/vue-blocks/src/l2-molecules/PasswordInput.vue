<script setup lang="ts">
import { computed, ref } from 'vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import ProgressBar from '../l1-atoms/ProgressBar.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    placeholder?: string;
    showStrength?: boolean;
    disabled?: boolean;
    invalid?: boolean;
  }>(),
  { placeholder: 'Enter secret...', showStrength: true, disabled: false, invalid: false },
);

const emit = defineEmits<{ change: [value: string] }>();
const revealed = ref(false);

const strength = computed(() => {
  const pw = props.value;
  let pts = 0;
  if (pw.length >= 8) pts += 30;
  if (pw.length >= 12) pts += 20;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) pts += 20;
  if (/\d/.test(pw)) pts += 15;
  if (/[^A-Za-z0-9]/.test(pw)) pts += 15;
  if (pts < 45) return { score: pts, label: 'Weak', tone: 'danger' as const };
  if (pts < 75) return { score: pts, label: 'Fair', tone: 'warn' as const };
  return { score: pts, label: 'Strong', tone: 'good' as const };
});
</script>

<template>
  <div class="space-y-1.5">
    <div class="relative flex items-center">
      <Input
        :id="id"
        :type="revealed ? 'text' : 'password'"
        :value="value"
        :placeholder="placeholder"
        :disabled="disabled"
        :invalid="invalid"
        dir="ltr"
        class-name="pe-9"
        @change="emit('change', $event)"
      />
      <button
        type="button"
        :aria-label="revealed ? 'Hide password' : 'Show password'"
        class="absolute end-2 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
        @click="revealed = !revealed"
      >
        <Icon :name="revealed ? 'eye-off' : 'eye'" :size="14" />
      </button>
    </div>
    <ProgressBar v-if="showStrength && value.length > 0" :value="strength.score" :label="`Strength: ${strength.label}`" :tone="strength.tone" />
  </div>
</template>
