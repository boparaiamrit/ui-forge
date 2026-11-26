<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { computeFloatingPosition } from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    triggerLabel: string;
    title?: string;
    align?: 'start' | 'end';
    ariaLabel?: string;
  }>(),
  { align: 'start' },
);

const open = ref(false);
const coords = ref({ top: 0, left: 0, maxHeight: 360 });
const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLDivElement | null>(null);

function reposition() {
  const tr = triggerRef.value?.getBoundingClientRect();
  if (!tr) return;
  const w = panelRef.value?.offsetWidth ?? 288;
  const h = panelRef.value?.offsetHeight ?? 200;
  const pos = computeFloatingPosition(
    { top: tr.top, left: tr.left, right: tr.right, bottom: tr.bottom, width: tr.width, height: tr.height },
    { width: w, height: h },
    { width: window.innerWidth, height: window.innerHeight },
    { align: props.align, gap: 6, rtl: document.documentElement.dir === 'rtl' },
  );
  coords.value = { top: pos.top, left: pos.left, maxHeight: pos.maxHeight };
}

function onEsc(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    open.value = false;
    triggerRef.value?.focus();
  }
}

function onDown(e: MouseEvent) {
  const target = e.target as Node;
  if (!triggerRef.value?.contains(target) && !panelRef.value?.contains(target)) open.value = false;
}

function detach() {
  window.removeEventListener('keydown', onEsc);
  window.removeEventListener('mousedown', onDown);
  window.removeEventListener('resize', reposition);
  window.removeEventListener('scroll', reposition, true);
}

watch(open, async (val) => {
  if (val) {
    await nextTick();
    reposition();
    window.addEventListener('keydown', onEsc);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
  } else {
    detach();
  }
});

onBeforeUnmount(detach);
</script>

<template>
  <span data-slot="popover" class="inline-flex">
    <button
      ref="triggerRef"
      type="button"
      :aria-expanded="open"
      aria-haspopup="dialog"
      :aria-label="ariaLabel ?? triggerLabel"
      class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-surface-muted cursor-pointer"
      @click="open = !open"
    >
      <Icon name="info" :size="13" class-name="text-primary" />
      <span>{{ triggerLabel }}</span>
    </button>
    <Teleport to="body">
      <div
        v-if="open"
        ref="panelRef"
        role="dialog"
        :aria-label="title ?? triggerLabel"
        data-slot="popover-content"
        :style="{ position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px`, maxHeight: `${coords.maxHeight}px` }"
        class="hf-animate-scale-in z-50 w-72 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-border bg-surface p-3.5 text-xs shadow-lg"
      >
        <div v-if="title" class="mb-2 flex items-center justify-between gap-2 border-b border-border pb-2">
          <span class="font-semibold text-foreground">{{ title }}</span>
          <Button size="sm" hierarchy="tertiary" aria-label="Close popover" class-name="h-6 w-6 p-0" @click="open = false">
            <Icon name="x" :size="12" />
          </Button>
        </div>
        <div class="space-y-2"><slot /></div>
      </div>
    </Teleport>
  </span>
</template>
