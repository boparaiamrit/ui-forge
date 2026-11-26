<script setup lang="ts">
import { computed, ref } from 'vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import HtmlPreviewFrame from '../l1-atoms/HtmlPreviewFrame.vue';
import Icon from '../l1-atoms/Icon.vue';

export interface DocumentPageItem {
  title: string;
  html: string;
}

const props = defineProps<{
  title: string;
  subtitle?: string;
  pages: readonly DocumentPageItem[];
}>();

const emit = defineEmits<{ download: [] }>();
const pageIdx = ref(0);
const zoom = ref(100);
const safeIdx = computed(() => Math.min(pageIdx.value, Math.max(0, props.pages.length - 1)));
const current = computed(() => props.pages[safeIdx.value]);

function handleExport() {
  emit('download');
  if (!current.value || typeof Blob === 'undefined') return;
  const blob = new Blob([`<!doctype html><html><head><meta charset="utf-8"><title>${props.title}</title></head><body>${props.pages.map((p) => p.html).join('<hr/>')}</body></html>`], {
    type: 'text/html;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${props.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <div data-slot="document-viewer" class="space-y-3 rounded-lg border border-border bg-surface p-3.5">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
      <div class="min-w-0">
        <div class="truncate text-xs font-semibold text-foreground">{{ title }}</div>
        <div v-if="subtitle" class="truncate text-[11px] text-muted-foreground">{{ subtitle }}</div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <Button size="sm" hierarchy="tertiary" aria-label="Zoom out" :disabled="zoom <= 75" @click="zoom = Math.max(75, zoom - 25)">
          <Icon name="zoom-out" :size="14" />
        </Button>
        <Badge tone="neutral">{{ zoom }}%</Badge>
        <Button size="sm" hierarchy="tertiary" aria-label="Zoom in" :disabled="zoom >= 125" @click="zoom = Math.min(125, zoom + 25)">
          <Icon name="zoom-in" :size="14" />
        </Button>
        <Button size="sm" hierarchy="secondary" :disabled="safeIdx <= 0" @click="pageIdx = Math.max(0, pageIdx - 1)">
          <Icon name="chevron-left" :size="13" />
        </Button>
        <span class="px-1 text-[11px] tabular-nums text-foreground">
          Page {{ safeIdx + 1 }} / {{ Math.max(1, pages.length) }}
        </span>
        <Button size="sm" hierarchy="secondary" :disabled="safeIdx >= pages.length - 1" @click="pageIdx = Math.min(pages.length - 1, pageIdx + 1)">
          <Icon name="chevron-right" :size="13" />
        </Button>
        <Button size="sm" hierarchy="primary" @click="handleExport">
          <Icon name="printer" :size="13" />
          Export Document
        </Button>
      </div>
    </div>

    <div v-if="current" class="overflow-auto" :style="zoom === 100 ? undefined : { transform: `scale(${zoom / 100})`, transformOrigin: 'top left' }">
      <HtmlPreviewFrame :html="current.html" :title="current.title" :height-px="260" />
    </div>
  </div>
</template>
