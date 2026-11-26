<script setup lang="ts">
import { hasPermission, type ActionSpec, type RoleProfile } from '@ui-forge/contracts';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

withDefaults(defineProps<{ actions: readonly ActionSpec[]; compact?: boolean; role?: RoleProfile }>(), { compact: false, role: 'admin' });
const emit = defineEmits<{ trigger: [action: ActionSpec] }>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <span v-for="action in actions" :key="action.id" :title="!hasPermission(action.permission, role) ? `Requires ${action.permission} permission` : undefined">
      <Button :hierarchy="action.hierarchy" :size="compact ? 'sm' : 'md'" :disabled="!hasPermission(action.permission, role)" @click="emit('trigger', action)">
        <Icon v-if="!hasPermission(action.permission, role)" name="lock" :size="13" />
        {{ action.label }}
      </Button>
    </span>
  </div>
</template>
