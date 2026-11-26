<script setup lang="ts">
import { computed, ref } from 'vue';
import { ICON_PATHS } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    html: string;
    title?: string;
    heightPx?: number;
    viewport?: 'desktop' | 'mobile';
    allowViewportToggle?: boolean;
  }>(),
  { title: 'Sandboxed HTML Preview', heightPx: 300, viewport: 'desktop', allowViewportToggle: true },
);

const currentViewport = ref<'desktop' | 'mobile'>(props.viewport);
const wrappedDoc = computed(
  () => `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;background:#fff;line-height:1.5;}</style></head><body>${props.html}</body></html>`,
);
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-border bg-surface-muted/40">
    <div class="flex items-center justify-between border-b border-border bg-surface px-3 py-1.5 text-[11px]">
      <span class="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" class="text-success" aria-hidden="true" v-html="ICON_PATHS['shield-check']" />
        {{ title }} · <span class="font-mono text-[10px]">sandbox=""</span>
      </span>
      <div v-if="allowViewportToggle" class="inline-flex items-center gap-1 rounded-md border border-border bg-surface-muted/60 p-0.5">
        <button type="button" aria-label="Desktop preview" :class="`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] cursor-pointer ${currentViewport === 'desktop' ? 'bg-surface font-medium text-foreground shadow-xs' : 'text-muted-foreground'}`" @click="currentViewport = 'desktop'">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" v-html="ICON_PATHS.monitor" /> Desktop
        </button>
        <button type="button" aria-label="Mobile preview" :class="`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] cursor-pointer ${currentViewport === 'mobile' ? 'bg-surface font-medium text-foreground shadow-xs' : 'text-muted-foreground'}`" @click="currentViewport = 'mobile'">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" v-html="ICON_PATHS.smartphone" /> Mobile
        </button>
      </div>
    </div>
    <div class="flex justify-center p-2">
      <iframe :title="title" sandbox="" :srcdoc="wrappedDoc" :style="{ height: `${heightPx}px`, width: currentViewport === 'mobile' ? '375px' : '100%' }" class="rounded border border-border bg-white transition-all" />
    </div>
  </div>
</template>
