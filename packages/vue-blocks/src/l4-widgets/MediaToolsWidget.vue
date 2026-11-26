<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { buildQueryKey, emitToast, executeQuery, type CropTransform, type WidgetSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import QrCode from '../l1-atoms/QrCode.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import DocumentViewer, { type DocumentPageItem } from '../l2-molecules/DocumentViewer.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import ImageCropDialog from '../l2-molecules/ImageCropDialog.vue';
import MarkdownView from '../l2-molecules/MarkdownView.vue';

export type MediaToolsSpec = Extract<WidgetSpec, { type: 'media-tools' }>;

const props = defineProps<{
  spec: MediaToolsSpec;
  workspaceId: string;
}>();

const SAMPLE_BRAND_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#0b7a3e"/></linearGradient></defs><rect width="320" height="320" fill="url(#g)"/><path d="M160 56 248 92v68c0 54-36 94-88 110-52-16-88-56-88-110V92Z" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-width="8"/><path d="m124 162 24 24 52-52" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>',
)}`;

const qrUrl = ref(props.spec.defaultQrUrl);
const cropOpen = ref(false);
const croppedUrl = ref(SAMPLE_BRAND_SVG);
const cropCount = ref(0);

const docQuery = useQuery({
  queryKey: computed(() => buildQueryKey(['studio', 'policy-doc'], props.workspaceId)),
  staleTime: 30_000,
  queryFn: ({ signal }) =>
    executeQuery<{ title: string; subtitle: string; pages: DocumentPageItem[] }>({
      endpoint: props.spec.documentEndpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});

const docData = computed(() => docQuery.data.value);

function handleCropped(dataUrl: string, tf: CropTransform) {
  croppedUrl.value = dataUrl;
  cropCount.value += 1;
  emitToast({ tone: 'good', title: 'Brand logo cropped', description: `Exported 256×256 PNG at ${tf.zoom.toFixed(2)}× zoom.` });
}
</script>

<template>
  <Skeleton v-if="docQuery.isPending.value" variant="media-tools" />
  <ErrorCard
    v-else-if="docQuery.isError.value"
    :title="spec.title ?? 'Media tools error'"
    :message="docQuery.error.value?.message ?? 'Failed to load document'"
    :widget-id="spec.id"
    @retry="docQuery.refetch()"
  />
  <div v-else-if="docData" data-media-tools-widget="true" class="space-y-4">
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <CardSurface elevated class-name="space-y-3 lg:col-span-5">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-foreground">Quishing QR Code Encoder</h3>
          <Badge tone="primary">ISO 18004 SVG</Badge>
        </div>
        <Input id="qr-url-input" :value="qrUrl" aria-label="QR code URL" placeholder="https://portal.ae.uiforge.dev/..." @change="qrUrl = $event" />
        <div class="flex items-center justify-center py-1">
          <QrCode :value="qrUrl" :size-px="164" label="Quishing lure QR" />
        </div>
      </CardSurface>

      <CardSurface elevated class-name="space-y-3 lg:col-span-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-foreground">Brand Cropper</h3>
          <Badge :tone="cropCount > 0 ? 'good' : 'neutral'">{{ cropCount > 0 ? `Cropped (${cropCount})` : 'Canvas' }}</Badge>
        </div>
        <div class="flex flex-col items-center gap-3 py-2">
          <img :src="croppedUrl" alt="Brand logo preview" data-cropped-preview="true" class="h-28 w-28 rounded-full border-2 border-primary/40 object-cover shadow-sm" />
          <Button size="sm" hierarchy="secondary" @click="cropOpen = true">
            <Icon name="crop" :size="14" />
            Open Image Cropper
          </Button>
        </div>
      </CardSurface>

      <CardSurface elevated class-name="space-y-2 lg:col-span-4">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-foreground">Safe GFM Markdown</h3>
          <Badge tone="good">Zero-XSS AST</Badge>
        </div>
        <MarkdownView :content="spec.markdownSample" />
      </CardSurface>
    </div>

    <DocumentViewer v-if="docData" :title="docData.title" :subtitle="docData.subtitle" :pages="docData.pages" />

    <ImageCropDialog
      :open="cropOpen"
      :image-url="SAMPLE_BRAND_SVG"
      title="Crop Workspace Brand Crest"
      circular
      @close="cropOpen = false"
      @confirm="handleCropped"
    />
  </div>
</template>
