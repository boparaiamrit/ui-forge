<script setup lang="ts">
import { ref } from 'vue';
import Icon from '../l1-atoms/Icon.vue';
import Badge from '../l1-atoms/Badge.vue';
import Input from '../l1-atoms/Input.vue';

const props = withDefaults(
  defineProps<{
    values: readonly string[];
    placeholder?: string;
    disabled?: boolean;
    id?: string;
  }>(),
  {
    placeholder: 'Type tag and press Enter...',
    disabled: false,
  },
);

const emit = defineEmits<{ change: [next: string[]] }>();
const draft = ref('');

function addDraft() {
  const clean = draft.value.trim().replace(/,+$/, '');
  if (!clean) return;
  if (!props.values.includes(clean)) emit('change', [...props.values, clean]);
  draft.value = '';
}
</script>

<template>
  <div class="space-y-2">
    <div class="flex flex-wrap gap-1.5">
      <Badge v-for="tag in values" :key="tag" tone="primary" size="md" class-name="gap-1">
        <span>{{ tag }}</span>
        <button
          type="button"
          :disabled="disabled"
          :aria-label="`Remove ${tag}`"
          class="rounded hover:bg-primary/20 cursor-pointer"
          @click="emit('change', values.filter((v) => v !== tag))"
        >
          <Icon name="x" :size="12" />
        </button>
      </Badge>
    </div>
    <div
      @keydown="(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addDraft(); } }"
    >
      <Input
        :id="id"
        :value="draft"
        :disabled="disabled"
        :placeholder="placeholder"
        @change="draft = $event"
        @blur="addDraft"
      />
    </div>
  </div>
</template>
