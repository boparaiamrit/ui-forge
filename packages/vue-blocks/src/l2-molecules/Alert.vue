<script setup lang="ts">
import { computed, ref } from 'vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';

export type AlertTone = 'neutral' | 'primary' | 'good' | 'warn' | 'danger';

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    tone?: AlertTone;
    dismissible?: boolean;
  }>(),
  { tone: 'primary', dismissible: false },
);

const emit = defineEmits<{ dismiss: [] }>();
const dismissed = ref(false);

const TONE_STYLE: Record<AlertTone, { box: string; icon: string; iconColor: string }> = {
  neutral: { box: 'border-border bg-surface-muted/45', icon: 'info', iconColor: 'text-muted-foreground' },
  primary: { box: 'border-primary/30 bg-primary/8', icon: 'sparkles', iconColor: 'text-primary' },
  good: { box: 'border-success/35 bg-success/10', icon: 'shield-check', iconColor: 'text-success' },
  warn: { box: 'border-warning/40 bg-warning/10', icon: 'alert-triangle', iconColor: 'text-warning' },
  danger: { box: 'border-destructive/40 bg-destructive/10', icon: 'shield-alert', iconColor: 'text-destructive' },
};

const st = computed(() => TONE_STYLE[props.tone]);

function onClose() {
  dismissed.value = true;
  emit('dismiss');
}
</script>

<template>
  <div
    v-if="!dismissed"
    data-slot="alert"
    :data-tone="tone"
    :role="tone === 'danger' || tone === 'warn' ? 'alert' : 'status'"
    :class="`hf-animate-in flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${st.box}`"
  >
    <div class="flex items-start gap-2.5 min-w-0">
      <span :class="`mt-0.5 shrink-0 ${st.iconColor}`">
        <Icon :name="st.icon" :size="15" />
      </span>
      <div class="min-w-0 space-y-0.5">
        <div class="font-semibold text-foreground">{{ title }}</div>
        <p v-if="description" class="text-muted-foreground leading-relaxed">{{ description }}</p>
      </div>
    </div>
    <Button v-if="dismissible" size="sm" hierarchy="tertiary" aria-label="Dismiss alert" class-name="h-6 w-6 shrink-0 p-0" @click="onClose">
      <Icon name="x" :size="12" />
    </Button>
  </div>
</template>
