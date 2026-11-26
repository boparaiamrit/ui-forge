<script setup lang="ts">
import { computed } from 'vue';
import {
  addConditionToGroup,
  addSubGroup,
  countFilterConditions,
  describeFilterTree,
  FILTER_OPERATORS_BY_TYPE,
  removeFilterNode,
  updateCondition,
  updateGroup,
  type FilterFieldDef,
  type FilterGroupNode,
  type FilterOperator,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import Combobox from '../l2-molecules/Combobox.vue';
import DatePicker from '../l2-molecules/DatePicker.vue';

const props = withDefaults(
  defineProps<{
    tree: FilterGroupNode;
    fields: readonly FilterFieldDef[];
    maxDepth?: number;
  }>(),
  { maxDepth: 3 },
);

const emit = defineEmits<{ change: [next: FilterGroupNode] }>();

const fieldOptions = computed(() => props.fields.map((f) => ({ value: f.id, label: f.label })));
const summary = computed(() => describeFilterTree(props.tree, props.fields));
const condCount = computed(() => countFilterConditions(props.tree));

function fieldDef(fieldId: string): FilterFieldDef {
  return props.fields.find((f) => f.id === fieldId) ?? props.fields[0]!;
}
function opOptionsFor(fieldId: string) {
  return FILTER_OPERATORS_BY_TYPE[fieldDef(fieldId).type].map((o) => ({ value: o.value, label: o.label }));
}
</script>

<template>
  <div class="space-y-3" data-filter-rule-builder="true">
    <div :data-rule-group="tree.id" class="space-y-2.5 rounded-lg border border-border bg-surface-muted/30 p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <Button size="sm" :hierarchy="tree.match === 'all' ? 'primary' : 'secondary'" @click="emit('change', updateGroup(tree, tree.id, { match: 'all' }))">
            Match ALL (AND)
          </Button>
          <Button size="sm" :hierarchy="tree.match === 'any' ? 'primary' : 'secondary'" @click="emit('change', updateGroup(tree, tree.id, { match: 'any' }))">
            Match ANY (OR)
          </Button>
          <Button size="sm" :hierarchy="tree.negate ? 'destructive' : 'tertiary'" @click="emit('change', updateGroup(tree, tree.id, { negate: !tree.negate }))">
            {{ tree.negate ? 'Exclude (NOT)' : 'Include' }}
          </Button>
        </div>
        <div class="flex items-center gap-1.5">
          <Button size="sm" hierarchy="secondary" @click="emit('change', addConditionToGroup(tree, tree.id, fields))">
            <Icon name="plus" :size="14" /> Add Condition
          </Button>
          <Button v-if="maxDepth > 1" size="sm" hierarchy="secondary" @click="emit('change', addSubGroup(tree, tree.id, fields, maxDepth))">
            <Icon name="folder-plus" :size="14" /> Add Group
          </Button>
        </div>
      </div>

      <div class="space-y-2">
        <template v-for="child in tree.children" :key="child.id">
          <div v-if="child.kind === 'condition'" :data-rule-condition="child.id" class="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-2">
            <div class="w-44">
              <Combobox aria-label="Rule field" :clearable="false" :value="child.field" :options="fieldOptions" @change="emit('change', updateCondition(tree, child.id, { field: $event }, fields))" />
            </div>
            <div class="w-36">
              <Combobox aria-label="Rule operator" :clearable="false" :value="child.operator" :options="opOptionsFor(child.field)" @change="emit('change', updateCondition(tree, child.id, { operator: $event as FilterOperator }, fields))" />
            </div>
            <div v-if="child.operator !== 'is_empty'" class="min-w-[160px] flex-1">
              <Combobox v-if="fieldDef(child.field).type === 'enum' && fieldDef(child.field).options" aria-label="Rule value" :clearable="false" :value="child.value" :options="fieldDef(child.field).options!" @change="emit('change', updateCondition(tree, child.id, { value: $event }, fields))" />
              <DatePicker v-else-if="fieldDef(child.field).type === 'date'" aria-label="Rule date value" :value="child.value" @change="emit('change', updateCondition(tree, child.id, { value: $event }, fields))" />
              <Input v-else :type="fieldDef(child.field).type === 'number' ? 'number' : 'text'" aria-label="Rule value" :value="child.value" placeholder="Enter value..." @change="emit('change', updateCondition(tree, child.id, { value: $event }, fields))" />
            </div>
            <Button size="sm" hierarchy="tertiary" aria-label="Remove condition" @click="emit('change', removeFilterNode(tree, child.id))">
              <Icon name="trash" :size="14" class-name="text-destructive" />
            </Button>
          </div>

          <div v-else :data-rule-group="child.id" class="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <Button size="sm" :hierarchy="child.match === 'all' ? 'primary' : 'secondary'" @click="emit('change', updateGroup(tree, child.id, { match: 'all' }))">Match ALL (AND)</Button>
                <Button size="sm" :hierarchy="child.match === 'any' ? 'primary' : 'secondary'" @click="emit('change', updateGroup(tree, child.id, { match: 'any' }))">Match ANY (OR)</Button>
                <Button size="sm" :hierarchy="child.negate ? 'destructive' : 'tertiary'" @click="emit('change', updateGroup(tree, child.id, { negate: !child.negate }))">{{ child.negate ? 'Exclude (NOT)' : 'Include' }}</Button>
              </div>
              <div class="flex items-center gap-1.5">
                <Button size="sm" hierarchy="secondary" @click="emit('change', addConditionToGroup(tree, child.id, fields))">
                  <Icon name="plus" :size="14" /> Add Condition
                </Button>
                <Button size="sm" hierarchy="tertiary" aria-label="Remove group" @click="emit('change', removeFilterNode(tree, child.id))">
                  <Icon name="trash" :size="14" class-name="text-destructive" />
                </Button>
              </div>
            </div>
            <div class="space-y-2">
              <div v-for="sub in child.children" :key="sub.id" :data-rule-condition="sub.id" class="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-2">
                <template v-if="sub.kind === 'condition'">
                  <div class="w-44">
                    <Combobox aria-label="Rule field" :clearable="false" :value="sub.field" :options="fieldOptions" @change="emit('change', updateCondition(tree, sub.id, { field: $event }, fields))" />
                  </div>
                  <div class="w-36">
                    <Combobox aria-label="Rule operator" :clearable="false" :value="sub.operator" :options="opOptionsFor(sub.field)" @change="emit('change', updateCondition(tree, sub.id, { operator: $event as FilterOperator }, fields))" />
                  </div>
                  <div v-if="sub.operator !== 'is_empty'" class="min-w-[160px] flex-1">
                    <Combobox v-if="fieldDef(sub.field).type === 'enum' && fieldDef(sub.field).options" aria-label="Rule value" :clearable="false" :value="sub.value" :options="fieldDef(sub.field).options!" @change="emit('change', updateCondition(tree, sub.id, { value: $event }, fields))" />
                    <DatePicker v-else-if="fieldDef(sub.field).type === 'date'" aria-label="Rule date value" :value="sub.value" @change="emit('change', updateCondition(tree, sub.id, { value: $event }, fields))" />
                    <Input v-else :type="fieldDef(sub.field).type === 'number' ? 'number' : 'text'" aria-label="Rule value" :value="sub.value" placeholder="Enter value..." @change="emit('change', updateCondition(tree, sub.id, { value: $event }, fields))" />
                  </div>
                  <Button size="sm" hierarchy="tertiary" aria-label="Remove condition" @click="emit('change', removeFilterNode(tree, sub.id))">
                    <Icon name="trash" :size="14" class-name="text-destructive" />
                  </Button>
                </template>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs">
      <span class="font-mono text-foreground">{{ summary || 'No active conditions' }}</span>
      <Badge tone="primary">{{ condCount }} condition(s)</Badge>
    </div>
  </div>
</template>
