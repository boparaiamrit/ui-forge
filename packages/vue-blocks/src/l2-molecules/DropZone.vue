<script setup lang="ts">
import { ref } from 'vue';
import { uploadMultipartFile } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import ProgressBar from '../l1-atoms/ProgressBar.vue';

export interface UploadedDropFile {
  fileId: string;
  fileName: string;
  sizeBytes: number;
}

const props = withDefaults(
  defineProps<{
    endpoint: string;
    workspaceId: string;
    accept?: string;
    maxFiles?: number;
    maxSizeMb?: number;
    label?: string;
    hint?: string;
    disabled?: boolean;
  }>(),
  {
    accept: '.csv,.xlsx,.json',
    maxFiles: 5,
    maxSizeMb: 10,
    label: 'Drag & drop CSV or directory files here',
    hint: 'Supports CSV, XLSX, or JSON up to 10 MB · Auto-validated against tenant schema',
    disabled: false,
  },
);

const emit = defineEmits<{ uploaded: [files: UploadedDropFile[]] }>();
const inputRef = ref<HTMLInputElement | null>(null);
const dragging = ref(false);
const uploading = ref(false);
const error = ref<string | null>(null);
const files = ref<UploadedDropFile[]>([]);

async function handleFiles(list: FileList | null) {
  if (!list || list.length === 0 || props.disabled) return;
  error.value = null;
  const chosen = Array.from(list).slice(0, props.maxFiles);
  const oversized = chosen.find((f) => f.size > props.maxSizeMb * 1024 * 1024);
  if (oversized) {
    error.value = `"${oversized.name}" exceeds ${props.maxSizeMb} MB limit.`;
    return;
  }
  uploading.value = true;
  try {
    const done: UploadedDropFile[] = [];
    for (const file of chosen) {
      done.push(await uploadMultipartFile({ endpoint: props.endpoint, file, workspaceId: props.workspaceId }));
    }
    const next = [...files.value, ...done].slice(0, props.maxFiles);
    files.value = next;
    emit('uploaded', next);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Upload failed';
  } finally {
    uploading.value = false;
    if (inputRef.value) inputRef.value.value = '';
  }
}

function onDrop(e: DragEvent) {
  dragging.value = false;
  void handleFiles(e.dataTransfer?.files ?? null);
}
</script>

<template>
  <div data-slot="drop-zone" class="space-y-2.5">
    <div
      role="region"
      :aria-label="label"
      :class="`flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-all ${
        dragging ? 'hf-drop-active border-primary bg-primary/10 scale-[1.01]' : 'border-border bg-surface-muted/35 hover:border-primary/50'
      }`"
      @dragover.prevent="!disabled && (dragging = true)"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
    >
      <input
        ref="inputRef"
        type="file"
        :multiple="maxFiles > 1"
        :accept="accept"
        :disabled="disabled"
        class="sr-only"
        aria-label="Choose files to upload"
        @change="handleFiles(($event.target as HTMLInputElement).files)"
      />
      <span class="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12 text-primary">
        <Icon name="upload" :size="18" />
      </span>
      <div class="space-y-0.5">
        <p class="text-xs font-semibold text-foreground">{{ label }}</p>
        <p class="text-[11px] text-muted-foreground">{{ hint }}</p>
      </div>
      <Button size="sm" hierarchy="secondary" :disabled="disabled || uploading" :loading="uploading" @click="inputRef?.click()">
        Browse Files
      </Button>
    </div>

    <ProgressBar v-if="uploading" :value="68" label="Uploading & validating batch..." tone="primary" show-value />
    <p v-if="error" role="alert" class="text-xs font-medium text-destructive">{{ error }}</p>

    <ul v-if="files.length > 0" class="space-y-1.5">
      <li
        v-for="f in files"
        :key="f.fileId"
        class="hf-animate-in flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="file-text" :size="14" class-name="shrink-0 text-primary" />
          <span class="truncate font-medium text-foreground">{{ f.fileName }}</span>
          <span class="shrink-0 text-[11px] tabular-nums text-muted-foreground">{{ Math.max(1, Math.round(f.sizeBytes / 1024)) }} KB</span>
        </div>
        <Badge tone="good">Staged</Badge>
      </li>
    </ul>
  </div>
</template>
