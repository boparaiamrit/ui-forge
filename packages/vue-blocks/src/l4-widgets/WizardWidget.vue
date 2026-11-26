<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQueryClient } from '@tanstack/vue-query';
import {
  emitToast,
  executeMutation,
  fetchRemoteOptions,
  FieldValidationError,
  hasPermission,
  resolveRemoteOption,
  uploadMultipartFile,
  type RoleProfile,
  type ShowWhenSpec,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Icon from '../l1-atoms/Icon.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';
import FormSection from '../l3-compounds/FormSection.vue';

export type WizardSpec = Extract<WidgetSpec, { type: 'wizard' }>;

const props = withDefaults(
  defineProps<{
    spec: WizardSpec;
    workspaceId: string;
    role?: RoleProfile;
  }>(),
  { role: 'admin' },
);

const emit = defineEmits<{ submitted: [] }>();

function initValues(spec: WizardSpec): Record<string, unknown> {
  const init: Record<string, unknown> = {};
  for (const step of spec.steps) {
    for (const f of step.section.fields) {
      if (f.defaultValue !== undefined) init[f.name] = f.defaultValue;
      else if (f.control === 'checkbox-group' || f.control === 'tags') init[f.name] = [];
      else if (f.control === 'checkbox' || f.control === 'switch') init[f.name] = false;
      else init[f.name] = '';
    }
  }
  return init;
}

function isVisible(cond: ShowWhenSpec | undefined, vals: Record<string, unknown>): boolean {
  if (!cond) return true;
  const actual = vals[cond.field];
  if (Array.isArray(cond.equals)) return cond.equals.includes(String(actual ?? ''));
  return actual === cond.equals;
}

const queryClient = useQueryClient();
const stepIdx = ref(0);
const values = ref<Record<string, unknown>>(initValues(props.spec));
const errors = ref<Record<string, string>>({});
const topError = ref('');

const allowed = computed(() => hasPermission(props.spec.permission, props.role));
const currentStep = computed(() => props.spec.steps[stepIdx.value]!);
const isLast = computed(() => stepIdx.value === props.spec.steps.length - 1);

const mutation = useMutation({
  mutationFn: (payload: Record<string, unknown>) =>
    executeMutation({
      endpoint: props.spec.mutation.endpoint,
      method: props.spec.mutation.method,
      workspaceId: props.workspaceId,
      payload,
    }),
  onSuccess: async (res) => {
    for (const key of props.spec.mutation.invalidateKeys) {
      await queryClient.invalidateQueries({ queryKey: key });
    }
    emitToast({ tone: 'good', title: 'Wizard completed', description: res.message });
    stepIdx.value = 0;
    values.value = initValues(props.spec);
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

function validateStep(): boolean {
  const next: Record<string, string> = {};
  for (const f of currentStep.value.section.fields) {
    if (!isVisible(f.showWhen, values.value)) continue;
    const val = values.value[f.name];
    if (f.required) {
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0);
      if (empty) next[f.name] = `${f.label} is required.`;
    }
  }
  errors.value = next;
  topError.value = '';
  return Object.keys(next).length === 0;
}

function handleFieldChange(name: string, value: unknown) {
  values.value = { ...values.value, [name]: value };
  const next = { ...errors.value };
  delete next[name];
  errors.value = next;
}
</script>

<template>
  <div class="space-y-4">
    <h2 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h2>
    <CardSurface class-name="flex flex-wrap items-center gap-3">
      <div v-for="(s, idx) in spec.steps" :key="s.id" class="flex items-center gap-2">
        <span
          :class="`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${idx < stepIdx ? 'bg-emerald-600 text-white' : idx === stepIdx ? 'bg-primary text-primary-foreground' : 'bg-surface-muted text-muted-foreground'}`"
        >
          <Icon v-if="idx < stepIdx" name="check" :size="14" />
          <span v-else>{{ idx + 1 }}</span>
        </span>
        <span :class="`text-xs font-medium ${idx === stepIdx ? 'text-foreground' : 'text-muted-foreground'}`">{{ s.title }}</span>
        <Badge v-if="idx < spec.steps.length - 1" tone="neutral">→</Badge>
      </div>
    </CardSurface>

    <ErrorCard v-if="topError" title="Wizard Error" :message="topError" :widget-id="spec.id" :show-retry="false" />

    <FormSection
      :section="currentStep.section"
      :values="values"
      :errors="errors"
      :resolve-remote="(ep, args) => fetchRemoteOptions({ endpoint: ep, workspaceId, ...args })"
      :resolve-remote-by-id="(ep, val, signal) => resolveRemoteOption({ endpoint: ep, value: val, workspaceId, signal })"
      :on-upload-file="(ep, file) => uploadMultipartFile({ endpoint: ep, file, workspaceId })"
      @field-change="handleFieldChange"
    />

    <div class="flex items-center justify-between">
      <Button hierarchy="secondary" :disabled="stepIdx === 0" @click="stepIdx = Math.max(0, stepIdx - 1)">Back</Button>
      <Button
        v-if="isLast"
        hierarchy="primary"
        :disabled="!allowed"
        :loading="mutation.isPending.value"
        @click="validateStep() && mutation.mutate(values)"
      >
        {{ spec.submitLabel }}
      </Button>
      <Button v-else hierarchy="primary" @click="validateStep() && (stepIdx += 1)">Next Step</Button>
    </div>
  </div>
</template>
