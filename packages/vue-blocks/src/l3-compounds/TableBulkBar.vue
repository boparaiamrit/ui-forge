<script setup lang="ts">
import type { ActionSpec, RoleProfile } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import ActionBar from '../l2-molecules/ActionBar.vue';

withDefaults(
  defineProps<{
    selectedCount: number;
    actions: readonly ActionSpec[];
    role?: RoleProfile;
  }>(),
  { role: 'admin' },
);

const emit = defineEmits<{ action: [action: ActionSpec]; clear: [] }>();
</script>

<template>
  <div
    v-if="selectedCount > 0"
    class="flex flex-wrap items-center justify-between gap-3 border-b border-primary/25 bg-primary/5 px-4 py-2.5"
  >
    <div class="flex items-center gap-2">
      <Badge tone="primary">{{ selectedCount }} selected</Badge>
      <Button size="sm" hierarchy="tertiary" @click="emit('clear')">Clear selection</Button>
    </div>
    <ActionBar compact :role="role" :actions="actions" @trigger="emit('action', $event)" />
  </div>
</template>
