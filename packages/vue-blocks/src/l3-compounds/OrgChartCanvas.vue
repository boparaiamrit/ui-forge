<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  computeOrgTreeLayout,
  ORG_NODE_H,
  ORG_NODE_W,
  type OrgNodeInput,
  type PositionedOrgNode,
} from '@ui-forge/contracts';
import Avatar from '../l1-atoms/Avatar.vue';
import Badge from '../l1-atoms/Badge.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = withDefaults(
  defineProps<{
    root: OrgNodeInput;
    selectedId?: string | null;
  }>(),
  { selectedId: null },
);

const emit = defineEmits<{ selectNode: [node: PositionedOrgNode] }>();

const collapsedIds = ref<string[]>([]);
const layout = computed(() => computeOrgTreeLayout(props.root, collapsedIds.value));

function toggleCollapse(id: string) {
  collapsedIds.value = collapsedIds.value.includes(id)
    ? collapsedIds.value.filter((x) => x !== id)
    : [...collapsedIds.value, id];
}
</script>

<template>
  <div data-slot="org-chart" class="overflow-x-auto rounded-lg border border-border bg-surface-muted/25 p-2">
    <div class="relative" :style="{ width: `${layout.width}px`, height: `${layout.height}px` }">
      <svg data-org-svg="true" :width="layout.width" :height="layout.height" class="pointer-events-none absolute inset-0">
        <path
          v-for="edge in layout.edges"
          :key="edge.id"
          :d="edge.path"
          fill="none"
          stroke="var(--hf-border, #94a3b8)"
          stroke-width="1.8"
        />
      </svg>

      <div
        v-for="node in layout.nodes"
        :key="node.id"
        :data-org-node-id="node.id"
        :style="{ left: `${node.x}px`, top: `${node.y}px`, width: `${ORG_NODE_W}px`, height: `${ORG_NODE_H}px` }"
        :class="`absolute flex flex-col justify-between rounded-lg border bg-surface p-2.5 shadow-sm transition-shadow cursor-pointer ${
          selectedId === node.id ? 'border-primary ring-2 ring-ring/30' : 'border-border hover:border-primary/60'
        }`"
        @click="emit('selectNode', node)"
      >
        <button
          type="button"
          class="flex items-center gap-2 min-w-0 text-left cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          @click.stop="emit('selectNode', node)"
        >
          <Avatar :name="node.name" size="sm" />
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-semibold text-foreground">{{ node.name }}</div>
            <div class="truncate text-[10px] text-muted-foreground">{{ node.role }}</div>
          </div>
        </button>
        <div class="flex items-center justify-between gap-1">
          <Badge :tone="node.riskScore >= 60 ? 'danger' : node.riskScore >= 40 ? 'warn' : 'good'">
            Risk {{ node.riskScore }}
          </Badge>
          <button
            v-if="node.childCount > 0"
            type="button"
            :aria-label="node.collapsed ? `Expand ${node.name} reports` : `Collapse ${node.name} reports`"
            class="inline-flex items-center gap-0.5 rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground hover:bg-primary/10 cursor-pointer"
            @click.stop="toggleCollapse(node.id)"
          >
            <Icon :name="node.collapsed ? 'plus' : 'minus'" :size="10" />
            {{ node.childCount }}
          </button>
          <span v-else class="text-[10px] text-muted-foreground">{{ node.department }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
