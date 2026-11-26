<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';

const props = withDefaults(
  defineProps<{ open: boolean; title: string; description: string; typedMatch?: string; confirmLabel?: string; loading?: boolean }>(),
  { confirmLabel: 'Confirm Delete', loading: false },
);
const emit = defineEmits<{ confirm: []; cancel: [] }>();
const typed = ref('');
watch(() => props.open, (isOpen) => { if (!isOpen) typed.value = ''; });
function onKey(e: KeyboardEvent) { if (props.open && e.key === 'Escape') emit('cancel'); }
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
const canConfirm = computed(() => !props.typedMatch || typed.value.trim() === props.typedMatch.trim());
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" aria-hidden="true" @click="emit('cancel')" />
    <div role="dialog" aria-modal="true" :aria-label="title" class="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl space-y-4">
      <div class="flex items-start gap-3">
        <div class="rounded-full bg-destructive/15 p-2 text-destructive"><Icon name="alert-triangle" :size="18" /></div>
        <div class="space-y-1">
          <h2 class="text-sm font-semibold text-foreground">{{ title }}</h2>
          <p class="text-xs text-muted-foreground">{{ description }}</p>
        </div>
      </div>
      <div v-if="typedMatch" class="space-y-1.5">
        <label for="typed-confirm-input" class="text-xs text-muted-foreground">Type <strong class="font-mono text-foreground">{{ typedMatch }}</strong> to confirm:</label>
        <Input id="typed-confirm-input" :value="typed" :placeholder="typedMatch" @change="typed = $event" />
      </div>
      <div class="flex justify-end gap-2 pt-1">
        <Button hierarchy="tertiary" @click="emit('cancel')">Cancel</Button>
        <Button hierarchy="destructive" :disabled="!canConfirm" :loading="loading" @click="emit('confirm')">{{ confirmLabel }}</Button>
      </div>
    </div>
  </div>
</template>
