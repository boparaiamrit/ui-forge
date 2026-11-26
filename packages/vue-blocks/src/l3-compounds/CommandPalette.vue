<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Badge from '../l1-atoms/Badge.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import ModalDialog from '../l2-molecules/ModalDialog.vue';

export interface CommandPaletteItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
}

const props = defineProps<{
  open: boolean;
  commands: readonly CommandPaletteItem[];
}>();

const emit = defineEmits<{
  close: [];
  execute: [id: string];
}>();

const query = ref('');
watch(() => props.open, (isOpen) => { if (!isOpen) query.value = ''; });

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.commands;
  return props.commands.filter(
    (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
  );
});

function run(id: string) {
  emit('execute', id);
  emit('close');
}
</script>

<template>
  <ModalDialog
    :open="open"
    title="Command Palette"
    description="Jump to any module, switch theme presets, or run quick actions (Ctrl+K / Cmd+K)."
    width="md"
    @close="emit('close')"
  >
    <div class="space-y-3">
      <div class="relative">
        <Icon name="search" :size="16" class-name="pointer-events-none absolute start-3 top-2.5 text-muted-foreground" />
        <Input id="command-palette-search" :value="query" placeholder="Type a page or command..." class-name="ps-9" @change="query = $event" />
      </div>
      <div class="max-h-72 overflow-y-auto divide-y divide-border rounded-lg border border-border">
        <button
          v-for="cmd in filtered"
          :key="cmd.id"
          type="button"
          class="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start text-xs hover:bg-surface-muted cursor-pointer"
          @click="run(cmd.id)"
        >
          <div class="flex items-center gap-2">
            <Badge tone="neutral">{{ cmd.group }}</Badge>
            <span class="font-medium text-foreground">{{ cmd.label }}</span>
          </div>
          <span class="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            {{ cmd.shortcut ?? '' }}
            <Icon name="corner-down-left" :size="12" />
          </span>
        </button>
        <div v-if="filtered.length === 0" class="py-6 text-center text-xs text-muted-foreground">No matching commands.</div>
      </div>
    </div>
  </ModalDialog>
</template>
