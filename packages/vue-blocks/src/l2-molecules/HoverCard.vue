<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { computeFloatingPosition } from '@ui-forge/contracts';
import CardSurface from '../l1-atoms/CardSurface.vue';

const props = withDefaults(
  defineProps<{
    triggerLabel: string;
    title?: string;
    subtitle?: string;
    align?: 'start' | 'end';
  }>(),
  { align: 'start' },
);

const open = ref(false);
const coords = ref({ top: 0, left: 0 });
const triggerRef = ref<HTMLButtonElement | null>(null);
let timer: ReturnType<typeof setTimeout> | null = null;

function schedule(next: boolean, delayMs: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    if (next && triggerRef.value) {
      const r = triggerRef.value.getBoundingClientRect();
      const pos = computeFloatingPosition(
        { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
        { width: 288, height: 180 },
        { width: window.innerWidth, height: window.innerHeight },
        { align: props.align, gap: 6, rtl: document.documentElement.dir === 'rtl' },
      );
      coords.value = { top: pos.top, left: pos.left };
    }
    open.value = next;
  }, delayMs);
}

onBeforeUnmount(() => { if (timer) clearTimeout(timer); });
</script>

<template>
  <span data-slot="hover-card" class="inline-flex">
    <button
      ref="triggerRef"
      type="button"
      class="inline-flex items-center gap-1 rounded-md border border-dashed border-primary/45 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 cursor-pointer"
      @mouseenter="schedule(true, 90)"
      @mouseleave="schedule(false, 150)"
      @focus="schedule(true, 0)"
      @blur="schedule(false, 120)"
      @click="schedule(!open, 0)"
    >
      {{ triggerLabel }}
    </button>
    <Teleport to="body">
      <div
        v-if="open"
        role="tooltip"
        data-slot="hover-card-content"
        :style="{ position: 'fixed', top: `${coords.top}px`, left: `${coords.left}px` }"
        class="hf-animate-scale-in z-50 w-72 max-w-[calc(100vw-1rem)]"
        @mouseenter="schedule(true, 0)"
        @mouseleave="schedule(false, 140)"
      >
        <CardSurface elevated class-name="space-y-2 text-xs shadow-xl">
          <div v-if="title">
            <div class="font-semibold text-foreground">{{ title }}</div>
            <div v-if="subtitle" class="text-[11px] text-muted-foreground">{{ subtitle }}</div>
          </div>
          <slot />
        </CardSurface>
      </div>
    </Teleport>
  </span>
</template>
