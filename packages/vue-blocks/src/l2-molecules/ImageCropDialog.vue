<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { clampCropTransform, computeCropSourceRect, type CropTransform } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    imageUrl: string;
    title?: string;
    circular?: boolean;
  }>(),
  { title: 'Crop Brand Logo / Avatar', circular: true },
);

const emit = defineEmits<{
  close: [];
  confirm: [croppedDataUrl: string, transform: CropTransform];
}>();

const VIEWPORT = 240;
const transform = ref<CropTransform>({ zoom: 1.25, offsetX: 0, offsetY: 0 });
const drag = ref<{ x: number; y: number; origX: number; origY: number } | null>(null);
const imgRef = ref<HTMLImageElement | null>(null);

function onKey(e: KeyboardEvent) { if (e.key === 'Escape') emit('close'); }
watch(() => props.open, (o) => {
  if (o) window.addEventListener('keydown', onKey);
  else window.removeEventListener('keydown', onKey);
}, { immediate: true });
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

function onPointerMove(e: PointerEvent) {
  if (!drag.value) return;
  transform.value = clampCropTransform({
    zoom: transform.value.zoom,
    offsetX: drag.value.origX + (e.clientX - drag.value.x),
    offsetY: drag.value.origY + (e.clientY - drag.value.y),
  }, VIEWPORT);
}

function onZoom(e: Event) {
  const z = Number((e.target as HTMLInputElement).value);
  transform.value = clampCropTransform({ ...transform.value, zoom: z }, VIEWPORT);
}

function exportCrop() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const img = imgRef.value;
  if (ctx && img && img.naturalWidth > 0) {
    const rect = computeCropSourceRect(img.naturalWidth, img.naturalHeight, VIEWPORT, transform.value);
    ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, 256, 256);
  } else if (ctx) {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 256);
  }
  emit('confirm', canvas.toDataURL('image/png'), transform.value);
  emit('close');
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/50 backdrop-blur-[1px]" @click="emit('close')" />
      <div
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        data-slot="image-crop-dialog"
        class="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl space-y-4"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Icon name="crop" :size="16" class-name="text-primary" />
            <h3 class="text-sm font-semibold text-foreground">{{ title }}</h3>
          </div>
          <Button size="sm" hierarchy="tertiary" aria-label="Close cropper" @click="emit('close')">
            <Icon name="x" :size="15" />
          </Button>
        </div>

        <div class="flex flex-col items-center gap-3">
          <div
            :style="{ width: `${VIEWPORT}px`, height: `${VIEWPORT}px` }"
            class="relative overflow-hidden rounded-lg border border-border bg-slate-900 select-none cursor-grab active:cursor-grabbing"
            @pointerdown="(e) => { drag = { x: e.clientX, y: e.clientY, origX: transform.offsetX, origY: transform.offsetY }; }"
            @pointermove="onPointerMove"
            @pointerup="drag = null"
            @pointerleave="drag = null"
          >
            <img
              ref="imgRef"
              :src="imageUrl"
              alt="Crop source"
              draggable="false"
              class="h-full w-full object-cover pointer-events-none"
              :style="{ transform: `translate(${transform.offsetX}px, ${transform.offsetY}px) scale(${transform.zoom})` }"
            />
            <div :class="`pointer-events-none absolute inset-4 border-2 border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.45)] ${circular ? 'rounded-full' : 'rounded-lg'}`" />
          </div>

          <div class="flex w-full items-center gap-3">
            <span class="text-xs font-medium text-muted-foreground">Zoom</span>
            <input type="range" aria-label="Crop zoom" min="1" max="3" step="0.05" :value="transform.zoom" class="flex-1 accent-primary cursor-pointer" @input="onZoom" />
            <Badge tone="neutral">{{ transform.zoom.toFixed(2) }}×</Badge>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-border pt-3">
          <Button size="sm" hierarchy="secondary" @click="emit('close')">Cancel</Button>
          <Button size="sm" hierarchy="primary" @click="exportCrop">Apply Crop</Button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
