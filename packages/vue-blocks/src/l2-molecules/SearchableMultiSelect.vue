<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { OptionItem } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Checkbox from '../l1-atoms/Checkbox.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    values: readonly string[];
    options: readonly OptionItem[];
    placeholder?: string;
    searchPlaceholder?: string;
    disabled?: boolean;
    ariaLabel?: string;
  }>(),
  { placeholder: 'Select one or more...', searchPlaceholder: 'Search options...', disabled: false },
);

const emit = defineEmits<{ change: [values: string[]] }>();
const open = ref(false);
const query = ref('');
const wrapRef = ref<HTMLDivElement | null>(null);

function onDoc(e: MouseEvent) { if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false; }
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); });

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? props.options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)) : props.options;
});
const selectedItems = computed(() => props.options.filter((o) => props.values.includes(o.value)));
function toggle(val: string) { emit('change', props.values.includes(val) ? props.values.filter((v) => v !== val) : [...props.values, val]); }
</script>

<template>
  <div ref="wrapRef" class="relative w-full">
    <button
      :id="id"
      type="button"
      :disabled="disabled"
      :aria-expanded="open"
      :aria-label="ariaLabel ?? placeholder"
      class="flex min-h-9 w-full flex-wrap items-center justify-between gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-foreground hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 cursor-pointer"
      @click="open = !open"
    >
      <div class="flex flex-wrap items-center gap-1">
        <span v-if="selectedItems.length === 0" class="text-muted-foreground">{{ placeholder }}</span>
        <Badge v-for="item in selectedItems.slice(0, 3)" :key="item.value" tone="primary">{{ item.label }}</Badge>
        <Badge v-if="selectedItems.length > 3" tone="neutral">+{{ selectedItems.length - 3 }}</Badge>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <span v-if="values.length > 0" role="button" tabindex="0" aria-label="Clear selection" class="rounded p-0.5 text-muted-foreground hover:bg-surface-muted" @click.stop="emit('change', [])">
          <Icon name="x" :size="12" />
        </span>
        <Icon name="chevrons-up-down" :size="14" class-name="text-muted-foreground" />
      </div>
    </button>

    <div v-if="open" class="absolute start-0 top-10 z-50 w-72 rounded-lg border border-border bg-surface p-2 shadow-xl space-y-2">
      <div class="relative">
        <Icon name="search" :size="13" class-name="pointer-events-none absolute start-2.5 top-2.5 text-muted-foreground" />
        <input v-model="query" type="text" :placeholder="searchPlaceholder" class="h-8 w-full rounded-md border border-border bg-surface ps-8 pe-2 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring" />
      </div>
      <div class="max-h-52 overflow-y-auto space-y-0.5">
        <label v-for="opt in filtered" :key="opt.value" class="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-surface-muted cursor-pointer">
          <Checkbox :checked="values.includes(opt.value)" :disabled="opt.disabled" @checked-change="toggle(opt.value)" />
          <span class="flex-1 truncate font-medium text-foreground">{{ opt.label }}</span>
          <Badge v-if="opt.badge" tone="neutral">{{ opt.badge }}</Badge>
        </label>
        <div v-if="filtered.length === 0" class="py-3 text-center text-xs text-muted-foreground">No matching options</div>
      </div>
      <div class="flex items-center justify-between border-t border-border pt-2">
        <Button size="sm" hierarchy="tertiary" @click="emit('change', options.filter((o) => !o.disabled).map((o) => o.value))">Select All</Button>
        <Button size="sm" hierarchy="tertiary" @click="emit('change', [])">Clear</Button>
      </div>
    </div>
  </div>
</template>
