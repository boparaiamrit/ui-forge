<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FlowNodeSpec, WidgetSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import FlowCanvas from '../l3-compounds/FlowCanvas.vue';

export type FlowSpec = Extract<WidgetSpec, { type: 'flow' }>;

const props = defineProps<{ spec: FlowSpec }>();

const nodes = ref<FlowNodeSpec[]>(props.spec.nodes.map((n) => ({ ...n })));
const selectedId = ref<string | null>(props.spec.nodes[0] ? props.spec.nodes[0].id : null);

watch(
  () => props.spec,
  (next) => {
    nodes.value = next.nodes.map((n) => ({ ...n }));
    selectedId.value = next.nodes[0] ? next.nodes[0].id : null;
  },
);

const selectedNode = computed(() => nodes.value.find((n) => n.id === selectedId.value) ?? null);

function onNodeMove(nodeId: string, x: number, y: number) {
  nodes.value = nodes.value.map((n) => (n.id === nodeId ? { ...n, x, y } : n));
}

function resetLayout() {
  nodes.value = props.spec.nodes.map((n) => ({ ...n }));
}
</script>

<template>
  <CardSurface elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <Badge tone="primary">{{ nodes.length }} nodes · {{ spec.edges.length }} edges (Zero-Dep SVG)</Badge>
    </div>

    <FlowCanvas
      :nodes="nodes"
      :edges="spec.edges"
      :selected-node-id="selectedId"
      @select-node="selectedId = $event"
      @node-move="onNodeMove"
      @reset-layout="resetLayout"
    />

    <div
      v-if="selectedNode"
      data-flow-inspector="true"
      class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs"
    >
      <div class="flex items-center gap-2">
        <Badge tone="primary">{{ selectedNode.kind }}</Badge>
        <strong class="text-foreground">{{ selectedNode.label }}</strong>
        <span v-if="selectedNode.subtitle" class="text-muted-foreground">— {{ selectedNode.subtitle }}</span>
      </div>
      <span class="font-mono text-[11px] text-muted-foreground">
        id={{ selectedNode.id }} · ({{ selectedNode.x }}, {{ selectedNode.y }})
      </span>
    </div>
  </CardSurface>
</template>
