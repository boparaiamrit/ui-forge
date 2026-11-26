<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { RemoteOption, RemotePageResult } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    fetchPage: (args: { query: string; page: number; pageSize: number; signal: AbortSignal }) => Promise<RemotePageResult>;
    resolveOption?: (value: string, signal: AbortSignal) => Promise<RemoteOption | null>;
    placeholder?: string;
    searchPlaceholder?: string;
    footerActionLabel?: string;
    pageSize?: number;
    debounceMs?: number;
    clearable?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
  }>(),
  { placeholder: 'Search remote list...', searchPlaceholder: 'Type to search server...', pageSize: 6, debounceMs: 150, clearable: true, disabled: false },
);

const emit = defineEmits<{ change: [value: string]; footerAction: [] }>();

const open = ref(false);
const query = ref('');
const page = ref(1);
const options = ref<RemoteOption[]>([]);
const recommended = ref<RemoteOption[]>([]);
const resolvedLabel = ref<RemoteOption | null>(null);
const total = ref(0);
const hasMore = ref(false);
const loading = ref(false);
const wrapRef = ref<HTMLDivElement | null>(null);

let activeCtrl: AbortController | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

function onDoc(e: MouseEvent) { if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false; }
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); activeCtrl?.abort(); });

watch(
  () => props.value,
  (val) => {
    if (!val || !props.resolveOption) { resolvedLabel.value = null; return; }
    const ctrl = new AbortController();
    void props.resolveOption(val, ctrl.signal).then((opt) => { if (!ctrl.signal.aborted) resolvedLabel.value = opt; }).catch(() => {});
  },
  { immediate: true },
);

function loadRemote() {
  if (!open.value) return;
  activeCtrl?.abort();
  if (timer) clearTimeout(timer);
  const ctrl = new AbortController();
  activeCtrl = ctrl;
  timer = setTimeout(() => {
    loading.value = true;
    void props.fetchPage({ query: query.value, page: page.value, pageSize: props.pageSize, signal: ctrl.signal })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        options.value = page.value === 1 ? res.options : [...options.value, ...res.options];
        if (page.value === 1) recommended.value = res.recommended;
        total.value = res.total;
        hasMore.value = res.hasMore;
      })
      .catch(() => {})
      .finally(() => { if (!ctrl.signal.aborted) loading.value = false; });
  }, page.value === 1 && query.value ? props.debounceMs : 0);
}

watch([open, query, page], loadRemote);

const activeOpt = computed(() => options.value.find((o) => o.value === props.value) ?? resolvedLabel.value);

function pick(opt: RemoteOption) {
  if (opt.disabled) return;
  emit('change', opt.value);
  resolvedLabel.value = opt;
  open.value = false;
}
</script>

<template>
  <div ref="wrapRef" class="relative w-full">
    <button
      :id="id"
      type="button"
      role="combobox"
      :aria-expanded="open"
      :aria-label="ariaLabel ?? placeholder"
      :disabled="disabled"
      class="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer"
      @click="open = !open"
    >
      <span :class="`truncate ${activeOpt || value ? '' : 'text-muted-foreground'}`">{{ activeOpt ? activeOpt.label : value || placeholder }}</span>
      <span class="inline-flex items-center gap-1 shrink-0">
        <span v-if="clearable && value" role="button" tabindex="0" aria-label="Clear selection" class="rounded p-0.5 text-muted-foreground hover:bg-surface-muted" @click.stop="emit('change', '')">
          <Icon name="x" :size="12" />
        </span>
        <Icon name="chevrons-up-down" :size="14" class-name="text-muted-foreground" />
      </span>
    </button>

    <div v-if="open" role="listbox" :aria-label="ariaLabel ?? 'Remote options'" class="absolute start-0 top-10 z-50 min-w-[280px] w-full rounded-lg border border-border bg-surface p-2 shadow-xl space-y-2">
      <div class="relative">
        <Icon name="search" :size="13" class-name="pointer-events-none absolute start-2.5 top-2.5 text-muted-foreground" />
        <input :value="query" type="text" :placeholder="searchPlaceholder" class="h-8 w-full rounded-md border border-border bg-surface ps-8 pe-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring" @input="query = ($event.target as HTMLInputElement).value; page = 1" />
      </div>
      <div class="max-h-60 overflow-y-auto space-y-1">
        <div v-if="recommended.length > 0 && !query" class="space-y-0.5 pb-1 border-b border-border">
          <div class="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Recommended</div>
          <button v-for="opt in recommended" :key="`rec-${opt.value}`" type="button" role="option" :aria-selected="opt.value === value" :disabled="opt.disabled" class="flex w-full items-start justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs hover:bg-surface-muted cursor-pointer disabled:opacity-50" @click="pick(opt)">
            <div class="min-w-0">
              <div class="truncate font-medium">{{ opt.label }}</div>
              <div v-if="opt.disabled && opt.disabledReason" class="text-[10px] text-warning">{{ opt.disabledReason }}</div>
              <div v-else-if="opt.description" class="truncate text-[10px] text-muted-foreground">{{ opt.description }}</div>
            </div>
            <Badge v-if="opt.badge" tone="neutral">{{ opt.badge }}</Badge>
          </button>
        </div>
        <button v-for="opt in options" :key="`opt-${opt.value}`" type="button" role="option" :aria-selected="opt.value === value" :disabled="opt.disabled" :class="`flex w-full items-start justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs cursor-pointer disabled:opacity-50 ${opt.value === value ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-surface-muted'}`" @click="pick(opt)">
          <div class="min-w-0">
            <div class="truncate font-medium">{{ opt.label }}</div>
            <div v-if="opt.disabled && opt.disabledReason" class="text-[10px] text-warning">{{ opt.disabledReason }}</div>
            <div v-else-if="opt.description" class="truncate text-[10px] text-muted-foreground">{{ opt.description }}</div>
          </div>
          <Badge v-if="opt.badge" tone="neutral">{{ opt.badge }}</Badge>
        </button>
        <div v-if="!loading && options.length === 0" class="py-4 text-center text-xs text-muted-foreground">No server records matched.</div>
      </div>
      <div class="flex items-center justify-between gap-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
        <span>Server-paged ({{ options.length }}/{{ total }})</span>
        <Button v-if="hasMore" size="sm" hierarchy="secondary" :loading="loading" @click="page += 1">Load more</Button>
        <Button v-else-if="footerActionLabel" size="sm" hierarchy="tertiary" @click="open = false; emit('footerAction')">
          <Icon name="plus" :size="12" /> {{ footerActionLabel }}
        </Button>
      </div>
    </div>
  </div>
</template>
