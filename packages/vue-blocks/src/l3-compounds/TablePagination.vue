<script setup lang="ts">
import { computed } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

const props = defineProps<{
  page: number;
  pageSize: number;
  total: number;
}>();

const emit = defineEmits<{ pageChange: [page: number] }>();

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const from = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1));
const to = computed(() => Math.min(props.total, props.page * props.pageSize));
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
    <span>
      Showing <strong class="text-foreground">{{ from }}</strong>–<strong class="text-foreground">{{ to }}</strong>
      of <strong class="text-foreground">{{ total }}</strong>
    </span>
    <div class="flex items-center gap-2">
      <Button size="sm" hierarchy="secondary" :disabled="page <= 1" @click="emit('pageChange', page - 1)">
        <Icon name="chevron-left" :size="14" class-name="rtl:rotate-180" />
        Prev
      </Button>
      <span class="px-1.5 tabular-nums text-foreground">Page {{ page }} / {{ totalPages }}</span>
      <Button size="sm" hierarchy="secondary" :disabled="page >= totalPages" @click="emit('pageChange', page + 1)">
        Next
        <Icon name="chevron-right" :size="14" class-name="rtl:rotate-180" />
      </Button>
    </div>
  </div>
</template>
