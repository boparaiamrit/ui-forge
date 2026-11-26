<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { contrastRatio, parseHexColor, pickReadableForeground } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Input from '../l1-atoms/Input.vue';

const props = withDefaults(
  defineProps<{ id?: string; value: string; swatches?: readonly string[]; disabled?: boolean }>(),
  { swatches: () => ['#1d4ed8', '#0b7a3e', '#0f766e', '#6d28d9', '#be123c', '#b45309', '#1e293b', '#0284c7'], disabled: false },
);

const emit = defineEmits<{ change: [hex: string] }>();
const open = ref(false);
const draft = ref(props.value || '#1d4ed8');
const wrapRef = ref<HTMLDivElement | null>(null);

watch(() => props.value, (v) => { if (v) draft.value = v; });
function onDoc(e: MouseEvent) { if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false; }
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); });

const validHex = computed(() => parseHexColor(props.value) ?? '#1d4ed8');
const ratio = computed(() => contrastRatio(validHex.value, pickReadableForeground(validHex.value)));
function handleTyped(next: string) { draft.value = next; const p = parseHexColor(next); if (p) emit('change', p); }
</script>

<template>
  <div ref="wrapRef" class="relative w-full">
    <button :id="id" type="button" :disabled="disabled" :aria-expanded="open" aria-label="Pick brand color" class="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer" @click="open = !open">
      <span class="inline-flex items-center gap-2">
        <span class="h-4 w-4 rounded-sm border border-border shrink-0" :style="{ backgroundColor: validHex }" />
        <span class="font-mono text-xs">{{ validHex }}</span>
      </span>
      <Badge :tone="ratio >= 4.5 ? 'good' : 'warn'">{{ ratio }}:1 AA</Badge>
    </button>

    <div v-if="open" class="absolute start-0 top-10 z-50 w-64 rounded-lg border border-border bg-surface p-3 shadow-xl space-y-3">
      <div class="grid grid-cols-4 gap-2">
        <button v-for="hex in swatches" :key="hex" type="button" :aria-label="`Color ${hex}`" :class="`h-7 rounded-md border cursor-pointer ${validHex === hex.toLowerCase() ? 'ring-2 ring-ring border-foreground' : 'border-border'}`" :style="{ backgroundColor: hex }" @click="emit('change', hex); draft = hex; open = false" />
      </div>
      <div class="space-y-1">
        <Input :value="draft" placeholder="#1d4ed8" dir="ltr" :invalid="Boolean(draft) && !parseHexColor(draft)" @change="handleTyped" />
        <div class="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>WCAG text contrast</span>
          <span class="font-mono font-medium text-foreground">{{ ratio }}:1</span>
        </div>
      </div>
    </div>
  </div>
</template>
