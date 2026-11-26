<script setup lang="ts">
import { ref } from 'vue';
import { snapSpan } from '@ui-forge/contracts';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    id: string;
    direction?: 'horizontal' | 'vertical';
    initialPercent?: number;
    minPercent?: number;
    maxPercent?: number;
    collapsible?: boolean;
    primaryLabel?: string;
    secondaryLabel?: string;
    span?: number | 'full';
  }>(),
  {
    direction: 'horizontal',
    initialPercent: 34,
    minPercent: 20,
    maxPercent: 75,
    collapsible: true,
    primaryLabel: 'Primary pane',
    secondaryLabel: 'Secondary pane',
  },
);

const emit = defineEmits<{ resize: [percent: number] }>();

const storageKey = `hf-forge:split:${props.id}`;
const containerRef = ref<HTMLDivElement | null>(null);
const collapsed = ref(false);
const percent = ref<number>(
  (() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? Number(localStorage.getItem(storageKey)) : NaN;
      return Number.isFinite(saved) && saved >= props.minPercent && saved <= props.maxPercent ? saved : props.initialPercent;
    } catch {
      return props.initialPercent;
    }
  })(),
);

function commitPercent(raw: number) {
  const clamped = Math.round(Math.max(props.minPercent, Math.min(props.maxPercent, raw)));
  percent.value = clamped;
  emit('resize', clamped);
  try {
    localStorage.setItem(storageKey, String(clamped));
  } catch {
    // ignore storage errors
  }
}

function startDrag(e: PointerEvent) {
  if (collapsed.value) return;
  e.preventDefault();
  const onMove = (ev: PointerEvent) => {
    const rect = containerRef.value?.getBoundingClientRect();
    if (!rect) return;
    const ratio =
      props.direction === 'horizontal'
        ? ((ev.clientX - rect.left) / rect.width) * 100
        : ((ev.clientY - rect.top) / rect.height) * 100;
    commitPercent(ratio);
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); commitPercent(percent.value - 4); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); commitPercent(percent.value + 4); }
  else if (e.key === 'Home') { e.preventDefault(); commitPercent(props.minPercent); }
  else if (e.key === 'End') { e.preventDefault(); commitPercent(props.maxPercent); }
}
</script>

<template>
  <div
    ref="containerRef"
    data-slot="split-pane"
    :data-split-id="id"
    :data-split-percent="collapsed ? 0 : percent"
    :data-span="snapSpan(span)"
    :class="`flex min-w-0 gap-3 ${direction === 'horizontal' ? 'flex-col lg:flex-row' : 'flex-col'}`"
  >
    <div v-if="!collapsed" :aria-label="primaryLabel" :data-split-primary="direction" class="min-w-0 shrink-0" :style="{ '--hf-split-basis': `${percent}%` }">
      <slot name="primary" />
    </div>

    <div
      role="separator"
      tabindex="0"
      :aria-orientation="direction === 'horizontal' ? 'vertical' : 'horizontal'"
      :aria-label="`Resize ${primaryLabel} and ${secondaryLabel}`"
      :aria-valuemin="minPercent"
      :aria-valuemax="maxPercent"
      :aria-valuenow="collapsed ? 0 : percent"
      :class="`group flex shrink-0 items-center justify-center gap-1 rounded-md border border-transparent hover:border-border hover:bg-surface-muted/70 focus-visible:outline-2 focus-visible:outline-ring ${
        direction === 'horizontal' ? 'hidden lg:flex lg:w-4 lg:flex-col cursor-col-resize' : 'h-4 w-full cursor-row-resize'
      }`"
      @pointerdown="startDrag"
      @keydown="handleKeyDown"
    >
      <Icon name="grip-vertical" :size="14" :class-name="`text-muted-foreground ${direction === 'horizontal' ? '' : 'rotate-90'}`" />
      <button
        v-if="collapsible"
        type="button"
        :aria-label="collapsed ? `Expand ${primaryLabel}` : `Collapse ${primaryLabel}`"
        class="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-foreground cursor-pointer"
        @pointerdown.stop
        @click="collapsed = !collapsed"
      >
        <Icon :name="collapsed ? 'panel-left-open' : 'panel-left-close'" :size="12" />
      </button>
    </div>

    <div :aria-label="secondaryLabel" class="min-w-0 flex-1">
      <slot name="secondary" />
    </div>
  </div>
</template>
