<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

export interface ContextMenuItem {
  id: string;
  label: string;
  destructive?: boolean;
  disabled?: boolean;
}

withDefaults(
  defineProps<{
    items: readonly ContextMenuItem[];
    ariaLabel?: string;
  }>(),
  { ariaLabel: 'Context menu' },
);

const emit = defineEmits<{ select: [id: string] }>();
const pos = ref<{ x: number; y: number } | null>(null);

function close() { pos.value = null; }
function onKey(e: KeyboardEvent) { if (e.key === 'Escape') pos.value = null; }
onMounted(() => { window.addEventListener('click', close); window.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { window.removeEventListener('click', close); window.removeEventListener('keydown', onKey); });

function openAt(e: MouseEvent) {
  e.preventDefault();
  pos.value = { x: e.clientX, y: e.clientY };
}
</script>

<template>
  <div class="contents" @contextmenu="openAt">
    <slot />
    <div
      v-if="pos"
      role="menu"
      :aria-label="ariaLabel"
      :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
      class="fixed z-50 min-w-[168px] rounded-lg border border-border bg-surface p-1 shadow-xl"
    >
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        role="menuitem"
        :disabled="item.disabled"
        :class="`flex w-full items-center rounded-md px-2.5 py-1.5 text-start text-xs cursor-pointer disabled:opacity-45 ${
          item.destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground hover:bg-surface-muted'
        }`"
        @click="pos = null; emit('select', item.id)"
      >
        {{ item.label }}
      </button>
    </div>
  </div>
</template>
