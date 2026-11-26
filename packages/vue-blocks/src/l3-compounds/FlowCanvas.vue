<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  computeFlowEdges,
  FLOW_NODE_H,
  FLOW_NODE_W,
  type FlowEdgeSpec,
  type FlowNodeKind,
  type FlowNodeSpec,
} from '@ui-forge/contracts';
import Badge, { type BadgeTone } from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    nodes: readonly FlowNodeSpec[];
    edges: readonly FlowEdgeSpec[];
    selectedNodeId?: string | null;
    showReset?: boolean;
  }>(),
  { selectedNodeId: null, showReset: true },
);

const emit = defineEmits<{
  selectNode: [nodeId: string];
  nodeMove: [nodeId: string, x: number, y: number];
  resetLayout: [];
}>();

const KIND_TONE: Record<FlowNodeKind, BadgeTone> = {
  trigger: 'primary',
  condition: 'warn',
  action: 'good',
  delay: 'neutral',
};

const KIND_ICON: Record<FlowNodeKind, string> = {
  trigger: 'play',
  condition: 'git-branch',
  action: 'shield-check',
  delay: 'clock',
};

const drag = ref<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
const computedEdges = computed(() => computeFlowEdges(props.nodes, props.edges));
const canvasW = computed(() => Math.max(760, ...props.nodes.map((n) => n.x + FLOW_NODE_W + 48)));
const canvasH = computed(() => Math.max(300, ...props.nodes.map((n) => n.y + FLOW_NODE_H + 48)));

function startDrag(node: FlowNodeSpec, e: PointerEvent) {
  emit('selectNode', node.id);
  drag.value = { id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y };
}

function onMove(e: PointerEvent) {
  if (!drag.value) return;
  const nextX = Math.max(12, Math.round(drag.value.origX + (e.clientX - drag.value.startX)));
  const nextY = Math.max(12, Math.round(drag.value.origY + (e.clientY - drag.value.startY)));
  emit('nodeMove', drag.value.id, nextX, nextY);
}
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>Drag nodes to rearrange the simulation playbook DAG. Click a node to inspect.</span>
      <Button v-if="showReset" size="sm" hierarchy="tertiary" @click="emit('resetLayout')">
        <Icon name="rotate-ccw" :size="13" />
        Reset Layout
      </Button>
    </div>

    <div
      data-flow-canvas="true"
      class="relative overflow-x-auto rounded-lg border border-border bg-surface-muted/30"
      :style="{
        backgroundImage: 'radial-gradient(circle, color-mix(in srgb, currentColor 14%, transparent) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }"
      @pointermove="onMove"
      @pointerup="drag = null"
      @pointerleave="drag = null"
    >
      <div class="relative" :style="{ width: `${canvasW}px`, height: `${canvasH}px` }">
        <svg data-flow-svg="true" :width="canvasW" :height="canvasH" class="pointer-events-none absolute inset-0">
          <defs>
            <marker id="hf-flow-arrow-vue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hf-primary, #1d4ed8)" />
            </marker>
          </defs>
          <g v-for="edge in computedEdges" :key="edge.id">
            <path
              :d="edge.path"
              fill="none"
              stroke="var(--hf-primary, #1d4ed8)"
              stroke-width="2"
              stroke-opacity="0.75"
              marker-end="url(#hf-flow-arrow-vue)"
            />
            <g v-if="edge.label">
              <rect
                :x="edge.labelX - edge.label.length * 3.4 - 6"
                :y="edge.labelY - 10"
                :width="edge.label.length * 6.8 + 12"
                height="16"
                rx="4"
                fill="var(--hf-surface, #ffffff)"
                stroke="var(--hf-border, #e2e8f0)"
                stroke-width="1"
              />
              <text
                :x="edge.labelX"
                :y="edge.labelY + 1"
                text-anchor="middle"
                font-size="10"
                font-weight="600"
                fill="currentColor"
                opacity="0.85"
              >
                {{ edge.label }}
              </text>
            </g>
          </g>
        </svg>

        <button
          v-for="node in nodes"
          :key="node.id"
          type="button"
          :data-flow-node-id="node.id"
          :style="{ left: `${node.x}px`, top: `${node.y}px`, width: `${FLOW_NODE_W}px`, height: `${FLOW_NODE_H}px` }"
          :class="`absolute flex flex-col justify-between rounded-lg border bg-surface p-2.5 text-start shadow-sm transition-shadow cursor-grab active:cursor-grabbing ${selectedNodeId === node.id ? 'border-primary ring-2 ring-ring/30' : 'border-border hover:border-primary/60'}`"
          @pointerdown="startDrag(node, $event)"
          @click="emit('selectNode', node.id)"
        >
          <div class="flex items-center justify-between gap-1.5">
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
              <Icon :name="KIND_ICON[node.kind]" :size="13" class-name="text-primary" />
              {{ node.label }}
            </span>
            <Badge :tone="KIND_TONE[node.kind]">{{ node.kind }}</Badge>
          </div>
          <span class="truncate text-[11px] text-muted-foreground">
            {{ node.subtitle ? node.subtitle : node.badge ? node.badge : `Node ${node.id}` }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
