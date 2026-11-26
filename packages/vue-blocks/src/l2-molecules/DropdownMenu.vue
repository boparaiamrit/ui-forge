<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { computeFloatingPosition } from '@ui-forge/contracts';
import Icon from '../l1-atoms/Icon.vue';

export interface DropdownMenuItem {
  id: string;
  label: string;
  destructive?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

const props = withDefaults(
  defineProps<{ items: readonly DropdownMenuItem[]; triggerLabel?: string; ariaLabel?: string; align?: 'start' | 'end' }>(),
  { ariaLabel: 'Open menu', align: 'end' },
);
const emit = defineEmits<{ select: [id: string] }>();
const open = ref(false);
const pos = ref({ top: 0, left: 0, maxHeight: 280 });
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLDivElement | null>(null);

function reposition() {
  const el = triggerRef.value;
  if (!el || typeof window === 'undefined') return;
  const rect = el.getBoundingClientRect();
  const estH = Math.min(320, props.items.length * 32 + 12);
  const rtl = document.documentElement.dir === 'rtl' || Boolean(el.closest('[dir="rtl"]'));
  const next = computeFloatingPosition(
    rect,
    { width: 188, height: estH },
    { width: window.innerWidth, height: window.innerHeight },
    { align: props.align, rtl },
  );
  pos.value = { top: next.top, left: next.left, maxHeight: next.maxHeight };
}

function onDoc(e: MouseEvent) {
  if (!open.value) return;
  const target = e.target as Node;
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return;
  open.value = false;
}
function onKey(e: KeyboardEvent) {
  if (open.value && e.key === 'Escape') {
    open.value = false;
    triggerRef.value?.focus();
  }
}

watch(open, (val) => {
  if (val) reposition();
});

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
</script>

<template>
  <div class="relative inline-block">
    <button
      ref="triggerRef"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="ariaLabel"
      class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
      @click="open = !open"
    >
      <span v-if="triggerLabel">{{ triggerLabel }}</span>
      <Icon v-else name="more-horizontal" :size="16" />
    </button>
    <Teleport to="body">
      <div
        v-if="open"
        ref="menuRef"
        role="menu"
        :aria-label="ariaLabel"
        :style="{ top: `${pos.top}px`, left: `${pos.left}px`, maxHeight: `${pos.maxHeight}px` }"
        class="fixed z-[70] min-w-[180px] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-xl"
      >
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          role="menuitem"
          :disabled="item.disabled"
          :class="`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${item.destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground hover:bg-surface-muted'}`"
          @click="!item.disabled && (open = false, emit('select', item.id), triggerRef?.focus())"
        >
          <span class="inline-flex items-center gap-1.5">
            <Icon v-if="item.disabled" name="lock" :size="12" />
            {{ item.label }}
          </span>
          <span v-if="item.disabled && item.disabledReason" class="text-[10px] text-muted-foreground">{{ item.disabledReason }}</span>
        </button>
      </div>
    </Teleport>
  </div>
</template>
