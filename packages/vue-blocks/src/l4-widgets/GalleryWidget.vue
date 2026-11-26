<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { buildQueryKey, executeQuery, type PaginatedResult, type WidgetSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import HtmlPreviewFrame from '../l1-atoms/HtmlPreviewFrame.vue';
import Icon from '../l1-atoms/Icon.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import Accordion from '../l2-molecules/Accordion.vue';
import EmptyState from '../l2-molecules/EmptyState.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import ModalDialog from '../l2-molecules/ModalDialog.vue';
import SearchInput from '../l2-molecules/SearchInput.vue';

export type GalleryWidgetSpec = Extract<WidgetSpec, { type: 'gallery' }>;

const props = defineProps<{
  spec: GalleryWidgetSpec;
  workspaceId: string;
}>();

const GRID_COLS = {
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

const search = ref('');
const previewItem = ref<Record<string, unknown> | null>(null);

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId, { search: search.value })),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<PaginatedResult<Record<string, unknown>>>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      search: search.value,
      pageSize: 12,
      signal,
    }),
});

const accordionItems = [
  {
    id: 'governance',
    title: 'Library Scope & OWASP Sandboxing Policy',
    badge: 'Zero-XSS',
    content: 'Every shared simulation template renders inside an isolated sandbox="" iframe with scripts blocked and workspace-scoped metadata.',
  },
  {
    id: 'reusability',
    title: 'Framework Portability',
    badge: 'L0-L6',
    content: 'GalleryWidget compiles from pure YAML into both React 19 and Vue 3.5 using shared L0 contracts and L2 ModalDialog.',
  },
];
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="gallery" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Library error'"
    :message="query.error.value?.message ?? 'Failed to load library'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="query.data.value" elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <div class="w-64">
        <SearchInput :value="search" :placeholder="spec.searchPlaceholder" @change="search = $event" />
      </div>
    </div>

    <EmptyState v-if="query.data.value.items.length === 0" title="No templates matched" description="Adjust your search query." action-label="Clear" @action="search = ''" />
    <div v-else :class="`grid gap-4 ${GRID_COLS[spec.columns]}`">
      <div v-for="item in query.data.value.items" :key="String(item.id)" class="flex flex-col justify-between gap-3 rounded-lg border border-border bg-surface-muted/20 p-4">
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <Badge tone="primary">{{ String(item[spec.badgeKey] ?? '') }}</Badge>
            <Badge tone="warn">{{ String(item[spec.metaKey] ?? '') }}</Badge>
          </div>
          <h4 class="text-sm font-semibold text-foreground">{{ String(item[spec.titleKey] ?? '') }}</h4>
          <p class="text-xs text-muted-foreground">{{ String(item[spec.subtitleKey] ?? '') }}</p>
        </div>
        <Button v-if="spec.previewHtmlKey" size="sm" hierarchy="secondary" @click="previewItem = item">
          <Icon name="eye" :size="14" /> Preview Lure
        </Button>
      </div>
    </div>

    <Accordion :items="accordionItems" />

    <ModalDialog
      :open="Boolean(previewItem)"
      :title="String(previewItem?.[spec.titleKey] ?? 'Template Preview')"
      :description="String(previewItem?.[spec.subtitleKey] ?? '')"
      width="lg"
      @close="previewItem = null"
    >
      <HtmlPreviewFrame v-if="previewItem && spec.previewHtmlKey" :html="String(previewItem[spec.previewHtmlKey] ?? '')" :height-px="260" />
      <template #footer>
        <Button hierarchy="primary" @click="previewItem = null">Close Preview</Button>
      </template>
    </ModalDialog>
  </CardSurface>
</template>
