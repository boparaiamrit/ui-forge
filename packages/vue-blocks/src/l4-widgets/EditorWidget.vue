<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQueryClient } from '@tanstack/vue-query';
import {
  dirForLocale,
  emitToast,
  executeMutation,
  hasPermission,
  type LocaleCode,
  type RoleProfile,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import type { RichTextProfile } from '../l2-molecules/RichTextEditor.vue';
import HtmlStudioCanvas from '../l3-compounds/HtmlStudioCanvas.vue';

export type EditorWidgetSpec = Extract<WidgetSpec, { type: 'editor' }>;

const props = withDefaults(
  defineProps<{
    spec: EditorWidgetSpec;
    workspaceId: string;
    role?: RoleProfile;
    dark?: boolean;
    locale?: LocaleCode;
  }>(),
  { role: 'admin', dark: false, locale: 'en' },
);

const emit = defineEmits<{ saved: [] }>();
const queryClient = useQueryClient();

const html = ref(props.spec.initialContent);
const profile = ref<RichTextProfile>(props.spec.defaultProfile);
const dirty = ref(false);
const allowed = computed(() => hasPermission(props.spec.permission, props.role));

const mutation = useMutation({
  mutationFn: () =>
    executeMutation({
      endpoint: props.spec.mutation?.endpoint ?? '/v1/studio/lure',
      method: props.spec.mutation?.method ?? 'POST',
      workspaceId: props.workspaceId,
      payload: { html: html.value, profile: profile.value },
    }),
  onSuccess: async (res) => {
    dirty.value = false;
    const keys = props.spec.mutation ? props.spec.mutation.invalidateKeys : [];
    for (const key of keys) {
      await queryClient.invalidateQueries({ queryKey: key });
    }
    emitToast({ tone: 'good', title: 'Template saved', description: res.message });
    emit('saved');
  },
  onError: (err) => {
    emitToast({ tone: 'danger', title: 'Save failed', description: err.message });
  },
});
</script>

<template>
  <CardSurface elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="space-y-0.5">
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge :tone="dirty ? 'warn' : 'good'">{{ dirty ? 'Unsaved changes' : 'Synced' }}</Badge>
        <Button v-if="spec.mutation" size="sm" hierarchy="primary" :disabled="!allowed" :loading="mutation.isPending.value" @click="mutation.mutate()">
          {{ spec.submitLabel }}
        </Button>
      </div>
    </div>

    <HtmlStudioCanvas
      :value="html"
      :profile="profile"
      :dark="dark"
      :dir="dirForLocale(locale)"
      :placeholder="spec.placeholder"
      :allow-source-mode="spec.allowSourceMode"
      :allow-preview="spec.allowPreview"
      :allow-profile-switch="spec.allowProfileSwitch"
      @change="html = $event; dirty = true"
      @profile-change="profile = $event; dirty = true"
    />
  </CardSurface>
</template>
