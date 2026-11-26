<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { normalizeTime24, parseTime24 } from '@ui-forge/contracts';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';

const props = withDefaults(
  defineProps<{ id?: string; value: string; placeholder?: string; disabled?: boolean }>(),
  { placeholder: 'HH:MM', disabled: false },
);
const emit = defineEmits<{ change: [value: string] }>();
const open = ref(false);
const wrapRef = ref<HTMLDivElement | null>(null);
const parsed = computed(() => parseTime24(props.value) ?? { hours: 9, minutes: 0 });
const QUICK_SLOTS = ['08:00', '09:00', '09:30', '10:00', '12:00', '14:00', '16:00', '18:00'];

function onDoc(e: MouseEvent) { if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false; }
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); });

function setHour(v: string) { const h = Number(v.replace(/\D/g, '')); if (Number.isFinite(h)) emit('change', normalizeTime24(h, parsed.value.minutes)); }
function setMin(v: string) { const m = Number(v.replace(/\D/g, '')); if (Number.isFinite(m)) emit('change', normalizeTime24(parsed.value.hours, m)); }
</script>

<template>
  <div ref="wrapRef" class="relative w-full">
    <button :id="id" type="button" :disabled="disabled" :aria-expanded="open" aria-label="Pick time" class="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm tabular-nums text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer" @click="open = !open">
      <span class="inline-flex items-center gap-2">
        <Icon name="clock" :size="14" class-name="text-muted-foreground" />
        <span :class="value ? '' : 'text-muted-foreground'">{{ value || placeholder }}</span>
      </span>
    </button>
    <div v-if="open" class="absolute start-0 top-10 z-50 w-60 rounded-lg border border-border bg-surface p-3 shadow-xl space-y-3">
      <div class="flex items-center gap-2">
        <Input :value="String(parsed.hours).padStart(2, '0')" aria-label="Hours" dir="ltr" @change="setHour" />
        <span class="font-bold text-muted-foreground">:</span>
        <Input :value="String(parsed.minutes).padStart(2, '0')" aria-label="Minutes" dir="ltr" @change="setMin" />
      </div>
      <div class="grid grid-cols-4 gap-1">
        <button v-for="slot in QUICK_SLOTS" :key="slot" type="button" :class="`rounded px-1.5 py-1 text-xs tabular-nums cursor-pointer ${value === slot ? 'bg-primary text-primary-foreground font-medium' : 'hover:bg-surface-muted text-foreground'}`" @click="emit('change', slot); open = false">{{ slot }}</button>
      </div>
    </div>
  </div>
</template>
