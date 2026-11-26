<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  computeFloatingPosition,
  DATE_RANGE_PRESETS,
  formatDateRangeValue,
  formatHumanDateRange,
  parseDateRange,
  parseIsoDate,
  resolveDatePreset,
  todayIsoInTimeZone,
  type DatePresetId,
} from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import CalendarGrid from '../l1-atoms/CalendarGrid.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    label?: string;
    value: string;
    placeholder?: string;
    timeZone?: string;
    locale?: string;
    disabled?: boolean;
  }>(),
  { placeholder: 'Select date range', timeZone: 'UTC', locale: 'en', disabled: false },
);

const emit = defineEmits<{ change: [value: string] }>();
const todayIso = computed(() => todayIsoInTimeZone(props.timeZone));
const parsed = computed(() => parseDateRange(props.value));
const initAnchor = parseIsoDate(parsed.value.from) ?? parseIsoDate(todayIso.value) ?? { year: 2026, month: 11, day: 1 };

const open = ref(false);
const pos = ref({ top: 0, left: 0, maxHeight: 420 });
const draftFrom = ref(parsed.value.from);
const draftTo = ref(parsed.value.to);
const viewYear = ref(initAnchor.year);
const viewMonth = ref(initAnchor.month);
const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLDivElement | null>(null);

watch(parsed, (p) => { draftFrom.value = p.from; draftTo.value = p.to; });

function reposition() {
  const el = triggerRef.value;
  if (!el || typeof window === 'undefined') return;
  const rect = el.getBoundingClientRect();
  const isNarrow = window.innerWidth < 640;
  const estW = isNarrow ? Math.min(340, window.innerWidth - 16) : 440;
  const estH = isNarrow ? 460 : 336;
  const rtl = document.documentElement.dir === 'rtl' || Boolean(el.closest('[dir="rtl"]'));
  const next = computeFloatingPosition(
    rect,
    { width: estW, height: estH },
    { width: window.innerWidth, height: window.innerHeight },
    { align: 'start', rtl },
  );
  pos.value = { top: next.top, left: next.left, maxHeight: next.maxHeight };
}

watch(open, (val) => { if (val) reposition(); });
function onDoc(e: MouseEvent) {
  if (!open.value) return;
  const target = e.target as Node;
  if (triggerRef.value?.contains(target) || panelRef.value?.contains(target)) return;
  open.value = false;
}
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') { open.value = false; triggerRef.value?.focus(); } }
onMounted(() => {
  document.addEventListener('mousedown', onDoc);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDoc);
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('resize', reposition);
  window.removeEventListener('scroll', reposition, true);
});

const display = computed(() => formatHumanDateRange(props.value, props.locale));

function handleDayClick(iso: string) {
  if (!draftFrom.value || (draftFrom.value && draftTo.value)) { draftFrom.value = iso; draftTo.value = ''; return; }
  const nextFrom = iso < draftFrom.value ? iso : draftFrom.value;
  const nextTo = iso < draftFrom.value ? draftFrom.value : iso;
  draftFrom.value = nextFrom; draftTo.value = nextTo;
  emit('change', formatDateRangeValue(nextFrom, nextTo));
  open.value = false;
}
function applyPreset(presetId: DatePresetId) {
  const r = resolveDatePreset(presetId, props.timeZone);
  draftFrom.value = r.from; draftTo.value = r.to;
  const p = parseIsoDate(r.from);
  if (p) { viewYear.value = p.year; viewMonth.value = p.month; }
  emit('change', formatDateRangeValue(r.from, r.to));
  open.value = false;
}
</script>

<template>
  <div class="relative inline-block max-w-full">
    <button ref="triggerRef" :id="id" type="button" :disabled="disabled" :aria-expanded="open" :aria-label="label ?? placeholder" class="inline-flex h-9 w-full sm:w-auto sm:min-w-[210px] items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-xs text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer" @click="open = !open">
      <span class="inline-flex items-center gap-1.5 truncate">
        <Icon name="calendar-range" :size="14" class-name="text-muted-foreground shrink-0" />
        <span v-if="label" class="font-medium text-muted-foreground">{{ label }}:</span>
        <span :class="display ? 'font-medium truncate' : 'text-muted-foreground truncate'">{{ display || placeholder }}</span>
      </span>
      <span v-if="value" role="button" tabindex="0" aria-label="Clear date range" class="rounded p-0.5 text-muted-foreground hover:bg-surface-muted" @click.stop="emit('change', '')">
        <Icon name="x" :size="12" />
      </span>
    </button>

    <Teleport to="body">
      <div v-if="open" ref="panelRef" :style="{ top: `${pos.top}px`, left: `${pos.left}px`, maxHeight: `${pos.maxHeight}px` }" class="fixed z-[70] flex max-w-[calc(100vw-1rem)] flex-col sm:flex-row gap-3 overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-xl">
        <div class="flex flex-row sm:flex-col flex-wrap gap-1 border-b sm:border-b-0 sm:border-e border-border pb-2 sm:pb-0 sm:pe-3 sm:min-w-[128px]">
          <div class="w-full px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Presets</div>
          <button v-for="preset in DATE_RANGE_PRESETS" :key="preset.id" type="button" class="rounded-md px-2 py-1.5 text-start text-xs text-foreground hover:bg-surface-muted cursor-pointer" @click="applyPreset(preset.id)">{{ preset.label }}</button>
        </div>
        <div class="space-y-2.5">
          <CalendarGrid :year="viewYear" :month="viewMonth" :today-iso="todayIso" :range-from="draftFrom" :range-to="draftTo || draftFrom" :locale="locale" @month-change="(y, m) => { viewYear = y; viewMonth = m; }" @select-date="handleDayClick" />
          <div class="flex items-center justify-between border-t border-border pt-2">
            <span class="text-[11px] text-muted-foreground">{{ draftFrom && !draftTo ? 'Pick end date...' : timeZone }}</span>
            <Button size="sm" hierarchy="tertiary" @click="emit('change', ''); open = false">Clear</Button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
