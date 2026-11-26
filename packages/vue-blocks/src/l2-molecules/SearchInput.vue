<script setup lang="ts">
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import Button from '../l1-atoms/Button.vue';

withDefaults(
  defineProps<{
    value: string;
    placeholder?: string;
  }>(),
  { placeholder: 'Search...' },
);

const emit = defineEmits<{ change: [value: string] }>();
</script>

<template>
  <div class="relative flex w-full max-w-sm items-center">
    <Icon name="search" :size="16" class-name="pointer-events-none absolute start-2.5 text-muted-foreground" />
    <Input
      type="search"
      :value="value"
      :placeholder="placeholder"
      class-name="ps-8 pe-8"
      @change="emit('change', $event)"
    />
    <div v-if="value" class="absolute end-1">
      <Button
        size="sm"
        hierarchy="tertiary"
        aria-label="Clear search"
        class-name="h-7 w-7 px-0"
        @click="emit('change', '')"
      >
        <Icon name="x" :size="14" />
      </Button>
    </div>
  </div>
</template>
