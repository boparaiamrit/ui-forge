<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import NodeEditor from 'node-editor';
import 'node-editor/css';
import Badge from '../l1-atoms/Badge.vue';

export type RichTextProfile = 'rich' | 'document' | 'email' | 'landing';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    profile?: RichTextProfile;
    placeholder?: string;
    dark?: boolean;
    dir?: 'auto' | 'ltr' | 'rtl';
    heightPx?: number;
  }>(),
  {
    profile: 'email',
    placeholder: 'Compose rich HTML content...',
    dark: false,
    dir: 'auto',
    heightPx: 240,
  },
);

const emit = defineEmits<{ change: [html: string] }>();

const hostRef = ref<HTMLDivElement | null>(null);
let instance: NodeEditor | null = null;
let lastHtml = props.value;

function destroyEditor() {
  if (!instance) return;
  try {
    instance.destroy();
  } catch {
    // ignore teardown error
  }
  instance = null;
}

function mountEditor() {
  destroyEditor();
  const host = hostRef.value;
  if (!host) return;
  host.innerHTML = '';

  const ed = new NodeEditor(host, {
    profile: props.profile,
    theme: props.dark ? 'dark' : 'light',
    direction: props.dir,
    placeholderText: props.placeholder,
    heightMin: props.heightPx,
    charCounterCount: true,
    toolbarPreset: 'minimal',
  });

  ed.html.set(lastHtml);
  ed.events.on('contentChanged', () => {
    const next = ed.html.get();
    if (next !== lastHtml) {
      lastHtml = next;
      emit('change', next);
    }
  });
  instance = ed;
}

onMounted(mountEditor);
onBeforeUnmount(destroyEditor);

watch(() => [props.profile, props.placeholder, props.heightPx] as const, mountEditor);
watch(() => props.dark, (isDark) => { instance?.setTheme(isDark ? 'dark' : 'light'); });
watch(() => props.dir, (nextDir) => { instance?.setDirection(nextDir); });
watch(
  () => props.value,
  (next) => {
    if (!instance || next === lastHtml) return;
    lastHtml = next;
    instance.html.set(next);
  },
);
</script>

<template>
  <div :id="id" :data-node-editor-profile="profile" class="min-w-0 max-w-full overflow-hidden rounded-lg border border-border bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-muted/40 px-3 py-1.5 text-[11px]">
      <span class="font-medium text-muted-foreground">NodeEditor WYSIWYG</span>
      <Badge tone="primary">OWASP: {{ profile }}</Badge>
    </div>
    <div ref="hostRef" class="min-w-0 max-w-full" :style="{ minHeight: `clamp(180px, 32dvh, ${heightPx}px)` }" />
  </div>
</template>
