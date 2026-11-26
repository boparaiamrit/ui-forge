<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  buildQueryKey,
  emitToast,
  executeMutation,
  executeQuery,
  fetchRemoteOptions,
  FieldValidationError,
  hasPermission,
  resolveRemoteOption,
  uploadMultipartFile,
  type LocaleCode,
  type RoleProfile,
  type ShowWhenSpec,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import FormSection from '../l3-compounds/FormSection.vue';

export type FormSpec = Extract<WidgetSpec, { type: 'form' }>;

const props = withDefaults(
  defineProps<{
    spec: FormSpec;
    workspaceId: string;
    role?: RoleProfile;
    timeZone?: string;
    locale?: LocaleCode;
    dark?: boolean;
  }>(),
  { role: 'admin', timeZone: 'UTC', locale: 'en', dark: false },
);

const emit = defineEmits<{ submitted: []; cancel: [] }>();

function buildInitial(spec: FormSpec): Record<string, unknown> {
  const init: Record<string, unknown> = {};
  for (const sec of spec.sections) {
    for (const field of sec.fields) {
      if (field.defaultValue !== undefined) init[field.name] = field.defaultValue;
      else if (field.control === 'checkbox-group' || field.control === 'tags' || field.control === 'multi-combobox') init[field.name] = [];
      else if (field.control === 'checkbox' || field.control === 'switch') init[field.name] = false;
      else if (field.control === 'slider') init[field.name] = field.min ?? 0;
      else init[field.name] = '';
    }
  }
  return init;
}

function isFieldVisible(cond: ShowWhenSpec | undefined, vals: Record<string, unknown>): boolean {
  if (!cond) return true;
  const actual = vals[cond.field];
  if (Array.isArray(cond.equals)) return cond.equals.includes(String(actual ?? ''));
  return actual === cond.equals;
}

const queryClient = useQueryClient();
const values = ref<Record<string, unknown>>(buildInitial(props.spec));
const dirty = ref(false);
const errors = ref<Record<string, string>>({});
const topError = ref('');
const allowed = computed(() => hasPermission(props.spec.permission, props.role));

const initialQuery = useQuery({
  enabled: computed(() => Boolean(props.spec.initialDataSource)),
  queryKey: computed(() => buildQueryKey(props.spec.initialDataSource?.queryKey ?? ['form-init', props.spec.id], props.workspaceId)),
  staleTime: props.spec.initialDataSource?.staleTimeMs ?? 30_000,
  queryFn: ({ signal }) =>
    executeQuery<Record<string, unknown>>({
      endpoint: props.spec.initialDataSource!.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});

watch(
  () => initialQuery.data.value,
  (loaded) => {
    if (loaded) {
      values.value = { ...values.value, ...loaded };
      dirty.value = false;
    }
  },
  { immediate: true },
);

const mutation = useMutation({
  mutationFn: (payload: Record<string, unknown>) =>
    executeMutation({
      endpoint: props.spec.mutation.endpoint,
      method: props.spec.mutation.method,
      workspaceId: props.workspaceId,
      payload,
    }),
  onSuccess: async (res) => {
    topError.value = '';
    dirty.value = false;
    for (const key of props.spec.mutation.invalidateKeys) {
      await queryClient.invalidateQueries({ queryKey: key });
    }
    emitToast({ tone: 'good', title: 'Saved', description: res.message });
    emit('submitted');
  },
  onError: (err) => {
    if (err instanceof FieldValidationError) {
      errors.value = err.fieldErrors;
      topError.value = err.message;
    } else {
      topError.value = err.message;
    }
  },
});

function handleFieldChange(name: string, value: unknown) {
  values.value = { ...values.value, [name]: value };
  dirty.value = true;
  const next = { ...errors.value };
  delete next[name];
  errors.value = next;
}

function handleSubmit() {
  if (!allowed.value) return;
  const next: Record<string, string> = {};
  for (const sec of props.spec.sections) {
    for (const field of sec.fields) {
      if (!isFieldVisible(field.showWhen, values.value)) continue;
      const val = values.value[field.name];
      if (field.required) {
        const empty =
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim() === '') ||
          (Array.isArray(val) && val.length === 0);
        if (empty) next[field.name] = `${field.label} is required.`;
      }
      if (field.control === 'email' && typeof val === 'string' && val.trim() && !val.includes('@')) {
        next[field.name] = 'Enter a valid email address.';
      }
    }
  }
  errors.value = next;
  topError.value = '';
  if (Object.keys(next).length > 0) return;
  mutation.mutate(values.value);
}
</script>

<template>
  <Skeleton v-if="spec.initialDataSource && initialQuery.isPending.value" variant="form" />
  <form v-else class="space-y-4" @submit.prevent="handleSubmit">
    <div v-if="spec.title" class="flex items-center justify-between gap-2">
      <div>
        <h2 class="text-sm font-semibold text-foreground">{{ spec.title }}</h2>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <Badge v-if="dirty" tone="warn">Unsaved edits</Badge>
    </div>

    <ErrorCard v-if="topError" title="Validation Error" :message="topError" :widget-id="spec.id" :show-retry="false" />

    <FormSection
      v-for="section in spec.sections"
      :key="section.id"
      :section="section"
      :values="values"
      :errors="errors"
      :time-zone="timeZone"
      :locale="locale"
      :dark="dark"
      :resolve-remote="(ep, args) => fetchRemoteOptions({ endpoint: ep, workspaceId, ...args })"
      :resolve-remote-by-id="(ep, val, signal) => resolveRemoteOption({ endpoint: ep, value: val, workspaceId, signal })"
      :on-upload-file="(ep, file) => uploadMultipartFile({ endpoint: ep, file, workspaceId })"
      @field-change="handleFieldChange"
    />

    <div class="flex items-center justify-end gap-2 pt-2">
      <Button hierarchy="tertiary" @click="emit('cancel')">{{ spec.cancelLabel }}</Button>
      <Button type="submit" hierarchy="primary" :disabled="!allowed" :loading="mutation.isPending.value">
        {{ spec.submitLabel }}
      </Button>
    </div>
  </form>
</template>
