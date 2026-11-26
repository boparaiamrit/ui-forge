<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { formatHumanIsoDate, parseIsoDate, todayIsoInTimeZone } from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import CalendarGrid from '../l1-atoms/CalendarGrid.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    placeholder?: string;
    timeZone?: string;
    locale?: string;
    minIso?: string;
    maxIso?: string;
    disabled?: boolean;
    ariaLabel?: string;
  }>(),
  { placeholder: 'Pick a date', timeZone: 'UTC', locale: 'en', disabled: false },
);

const emit = defineEmits<{ change: [iso: string] }>();
const todayIso = computed(() => todayIsoInTimeZone(props.timeZone));
const initAnchor = parseIsoDate(props.value) ?? parseIsoDate(todayIso.value) ?? { year: 2026, month: 11, day: 1 };
const open = ref(false);
const viewYear = ref(initAnchor.year);
const viewMonth = ref(initAnchor.month);
const wrapRef = ref<HTMLDivElement | null>(null);

watch(() => props.value, (next) => { const p = parseIsoDate(next); if (p) { viewYear.value = p.year; viewMonth.value = p.month; } });
function onDoc(e: MouseEvent) { if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false; }
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); });

const display = computed(() => formatHumanIsoDate(props.value, props.locale));
function pick(iso: string) { emit('change', iso); open.value = false; }
</script>

<template>
  <div ref="wrapRef" class="relative w-full">
    <button :id="id" type="button" :disabled="disabled" :aria-expanded="open" :aria-label="ariaLabel ?? placeholder" class="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer" @click="open = !open">
      <span class="inline-flex items-center gap-2 truncate">
        <Icon name="calendar" :size="14" class-name="text-muted-foreground" />
        <span :class="display ? '' : 'text-muted-foreground'">{{ display || placeholder }}</span>
      </span>
      <span v-if="value" role="button" tabindex="0" aria-label="Clear date" class="rounded p-0.5 text-muted-foreground hover:bg-surface-muted" @click.stop="emit('change', '')">
        <Icon name="x" :size="12" />
      </span>
    </button>

    <div v-if="open" class="absolute start-0 top-10 z-50 rounded-lg border border-border bg-surface p-3 shadow-xl space-y-2.5">
      <CalendarGrid :year="viewYear" :month="viewMonth" :today-iso="todayIso" :selected-iso="value" :min-iso="minIso" :max-iso="maxIso" :locale="locale" @month-change="(y, m) => { viewYear = y; viewMonth = m; }" @select-date="pick" />
      <div class="flex items-center justify-between border-t border-border pt-2">
        <Button size="sm" hierarchy="tertiary" @click="pick(todayIso)">Today</Button>
        <span class="text-[10px] text-muted-foreground">{{ timeZone }}</span>
      </div>
    </div>
  </div>
</template>
