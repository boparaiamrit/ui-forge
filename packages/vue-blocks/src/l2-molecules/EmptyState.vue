<script setup lang="ts">
import Icon from '../l1-atoms/Icon.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Button from '../l1-atoms/Button.vue';

defineProps<{
  title: string;
  description?: string;
  actionLabel?: string;
}>();

const emit = defineEmits<{ action: [] }>();
</script>

<template>
  <CardSurface class-name="flex flex-col items-center justify-center gap-2 py-10 text-center">
    <div class="flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-muted-foreground">
      <Icon name="inbox" :size="20" />
    </div>
    <h4 class="text-sm font-semibold text-foreground">{{ title }}</h4>
    <p v-if="description" class="max-w-md text-xs text-muted-foreground">{{ description }}</p>
    <div v-if="actionLabel" class="mt-2">
      <Button hierarchy="secondary" size="sm" @click="emit('action')">{{ actionLabel }}</Button>
    </div>
  </CardSurface>
</template>
