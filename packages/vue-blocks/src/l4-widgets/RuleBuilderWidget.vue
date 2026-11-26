<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation } from '@tanstack/vue-query';
import {
  createDefaultFilterTree,
  describeFilterTree,
  emitToast,
  executeMutation,
  hasPermission,
  type FilterGroupNode,
  type RoleProfile,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import FilterRuleBuilder from '../l3-compounds/FilterRuleBuilder.vue';

export type RuleBuilderWidgetSpec = Extract<WidgetSpec, { type: 'rule-builder' }>;

const props = withDefaults(
  defineProps<{
    spec: RuleBuilderWidgetSpec;
    workspaceId: string;
    role?: RoleProfile;
  }>(),
  { role: 'admin' },
);

const emit = defineEmits<{ saved: [] }>();
const tree = ref<FilterGroupNode>(createDefaultFilterTree(props.spec.fields));
const allowed = computed(() => hasPermission(props.spec.permission, props.role));

const mutation = useMutation({
  mutationFn: () =>
    executeMutation({
      endpoint: props.spec.mutation?.endpoint ?? '/v1/studio/rules',
      method: props.spec.mutation?.method ?? 'POST',
      workspaceId: props.workspaceId,
      payload: { tree: tree.value, summary: describeFilterTree(tree.value, props.spec.fields) },
    }),
  onSuccess: (res) => {
    emitToast({ tone: 'good', title: 'Rules saved', description: res.message });
    emit('saved');
  },
  onError: (err) => {
    emitToast({ tone: 'danger', title: 'Rule save failed', description: err.message });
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
      <Button v-if="spec.mutation" size="sm" hierarchy="primary" :disabled="!allowed" :loading="mutation.isPending.value" @click="mutation.mutate()">
        {{ spec.submitLabel }}
      </Button>
    </div>

    <FilterRuleBuilder :tree="tree" :fields="spec.fields" @change="tree = $event" />
  </CardSurface>
</template>
