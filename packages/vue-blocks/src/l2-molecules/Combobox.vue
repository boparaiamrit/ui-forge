<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { OptionItem } from '@ui-forge/contracts';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    options: readonly OptionItem[];
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    disabled?: boolean;
    clearable?: boolean;
    ariaLabel?: string;
  }>(),
  { placeholder: 'Select an option...', searchPlaceholder: 'Search...', emptyMessage: 'No matching options', disabled: false, clearable: true },
);

const emit = defineEmits<{ change: [value: string] }>();
const open = ref(false);
const query = ref('');
const wrapRef = ref<HTMLDivElement | null>(null);

function onDoc(e: MouseEvent) { if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false; }
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); });

const selected = computed(() => props.options.find((o) => o.value === props.value));
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.options;
  return props.options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
});

function pick(val: string) {
  emit('change', val);
  open.value = false;
  query.value = '';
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
      <span :class="`truncate ${selected ? '' : 'text-muted-foreground'}`">{{ selected ? selected.label : placeholder }}</span>
      <span class="inline-flex items-center gap-1 shrink-0">
        <span v-if="clearable && value" role="button" tabindex="0" aria-label="Clear selection" class="rounded p-0.5 text-muted-foreground hover:bg-surface-muted hover:text-foreground" @click.stop="emit('change', '')">
          <Icon name="x" :size="12" />
        </span>
        <Icon name="chevrons-up-down" :size="14" class-name="text-muted-foreground" />
      </span>
    </button>

    <div v-if="open" role="listbox" :aria-label="ariaLabel ?? 'Options'" class="absolute start-0 top-10 z-50 min-w-[220px] w-full rounded-lg border border-border bg-surface p-2 shadow-xl space-y-1.5">
      <div class="relative">
        <Icon name="search" :size="13" class-name="pointer-events-none absolute start-2.5 top-2.5 text-muted-foreground" />
        <input v-model="query" type="text" :placeholder="searchPlaceholder" class="h-8 w-full rounded-md border border-border bg-surface ps-8 pe-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring" />
      </div>
      <div class="max-h-56 overflow-y-auto space-y-0.5">
        <button
          v-for="opt in filtered"
          :key="opt.value"
          type="button"
          role="option"
          :aria-selected="opt.value === value"
          :disabled="opt.disabled"
          :class="`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs cursor-pointer disabled:opacity-45 ${
            opt.value === value ? 'bg-primary/10 font-semibold text-primary' : 'text-foreground hover:bg-surface-muted'
          }`"
          @click="pick(opt.value)"
        >
          <span class="truncate">{{ opt.label }}</span>
          <Icon v-if="opt.value === value" name="check" :size="13" />
        </button>
        <div v-if="filtered.length === 0" class="py-3 text-center text-xs text-muted-foreground">{{ emptyMessage }}</div>
      </div>
    </div>
  </div>
</template>
