<script setup lang="ts">
import { ref } from 'vue';
import type { WidgetSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import type { RichTextProfile } from '../l2-molecules/RichTextEditor.vue';
import HtmlStudioCanvas from '../l3-compounds/HtmlStudioCanvas.vue';

export type CustomSlotSpec = Extract<WidgetSpec, { type: 'custom-slot' }>;

defineProps<{
  spec: CustomSlotSpec;
  workspaceId: string;
}>();

const html = ref(
  '<h2>Action Required: Verify Your Corporate MFA Device</h2><p>Hello <strong>{{first_name}}</strong>, an unrecognised sign-in was attempted on your account. Click below to review.</p><p><a href="https://example.invalid/verify">Review Sign-In Activity</a></p>',
);
const profile = ref<RichTextProfile>('email');
</script>

<template>
  <CardSurface elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-sm font-semibold text-foreground">{{ spec.title ?? 'Custom Studio Slot' }}</h3>
        <p class="text-xs text-muted-foreground">
          Registered escape-hatch plugin ({{ spec.registryKey }}) inside L4 WidgetBoundary · workspace {{ workspaceId }}
        </p>
      </div>
      <Badge tone="primary">CustomSlot: {{ spec.registryKey }}</Badge>
    </div>

    <HtmlStudioCanvas :value="html" :profile="profile" @change="html = $event" @profile-change="profile = $event" />
  </CardSurface>
</template>
