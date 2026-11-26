<script setup lang="ts">
import { ref } from 'vue';
import Icon from '../l1-atoms/Icon.vue';
import Button from '../l1-atoms/Button.vue';
import Badge from '../l1-atoms/Badge.vue';

const props = withDefaults(
  defineProps<{
    value: string;
    onUpload: (file: File) => Promise<{ fileId: string; fileName: string; sizeBytes: number }>;
    accept?: string;
    disabled?: boolean;
    id?: string;
  }>(),
  { disabled: false },
);

const emit = defineEmits<{ change: [value: string] }>();

const inputRef = ref<HTMLInputElement | null>(null);
const uploading = ref(false);
const meta = ref('');
const error = ref('');

async function handleFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploading.value = true;
  error.value = '';
  try {
    const res = await props.onUpload(file);
    meta.value = `${res.fileName} (${Math.max(1, Math.round(res.sizeBytes / 1024))} KB)`;
    emit('change', res.fileId);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Upload failed';
  } finally {
    uploading.value = false;
  }
}

function clear() {
  meta.value = '';
  emit('change', '');
}
</script>

<template>
  <div class="space-y-1.5">
    <input
      ref="inputRef"
      :id="id"
      type="file"
      :accept="accept"
      :disabled="disabled || uploading"
      class="sr-only"
      @change="handleFile"
    />
    <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-border bg-surface-muted/30 px-3 py-2.5">
      <div class="flex items-center gap-2 min-w-0 text-xs">
        <template v-if="value">
          <Icon name="file-check" :size="16" class-name="text-emerald-600" />
          <span class="truncate font-medium text-foreground">{{ meta || value }}</span>
          <Badge tone="good">Uploaded</Badge>
        </template>
        <span v-else class="text-muted-foreground">Select CSV, HTML, or lure attachment</span>
      </div>
      <div class="flex items-center gap-1.5">
        <Button
          size="sm"
          hierarchy="secondary"
          :disabled="disabled"
          :loading="uploading"
          @click="inputRef?.click()"
        >
          <Icon name="upload" :size="14" />
          {{ value ? 'Replace' : 'Upload File' }}
        </Button>
        <Button v-if="value" size="sm" hierarchy="tertiary" aria-label="Remove uploaded file" @click="clear">
          <Icon name="x" :size="14" />
        </Button>
      </div>
    </div>
    <p v-if="error" class="text-xs text-destructive">{{ error }}</p>
  </div>
</template>
