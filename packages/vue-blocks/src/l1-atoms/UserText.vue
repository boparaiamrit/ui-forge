<script setup lang="ts">
withDefaults(
  defineProps<{
    text: string;
    className?: string;
  }>(),
  { className: '' },
);
</script>

<template>
  <bdi dir="auto" :class="className">{{ text }}</bdi>
</template>
