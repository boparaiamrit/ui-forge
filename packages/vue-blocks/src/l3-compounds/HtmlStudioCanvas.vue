<script setup lang="ts">
import { ref } from 'vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import HtmlPreviewFrame from '../l1-atoms/HtmlPreviewFrame.vue';
import Icon from '../l1-atoms/Icon.vue';
import Textarea from '../l1-atoms/Textarea.vue';
import RadioGroupField from '../l2-molecules/RadioGroupField.vue';
import RichTextEditor, { type RichTextProfile } from '../l2-molecules/RichTextEditor.vue';

const props = withDefaults(
  defineProps<{
    value: string;
    profile: RichTextProfile;
    dark?: boolean;
    dir?: 'auto' | 'ltr' | 'rtl';
    placeholder?: string;
    allowSourceMode?: boolean;
    allowPreview?: boolean;
    allowProfileSwitch?: boolean;
  }>(),
  {
    dark: false,
    dir: 'auto',
    allowSourceMode: true,
    allowPreview: true,
    allowProfileSwitch: true,
  },
);

const emit = defineEmits<{
  change: [html: string];
  profileChange: [profile: RichTextProfile];
}>();

const mode = ref<'split' | 'visual' | 'source'>(props.allowPreview ? 'split' : 'visual');

const PROFILE_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'rich', label: 'Rich' },
  { value: 'document', label: 'Document' },
  { value: 'landing', label: 'Landing' },
];
</script>

<template>
  <div class="space-y-3" data-studio-canvas="true">
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/40 px-3 py-2">
      <div class="flex flex-wrap items-center gap-2">
        <Button size="sm" :hierarchy="mode === 'visual' ? 'primary' : 'secondary'" @click="mode = 'visual'">
          <Icon name="eye" :size="14" /> Visual
        </Button>
        <Button v-if="allowPreview" size="sm" :hierarchy="mode === 'split' ? 'primary' : 'secondary'" @click="mode = 'split'">
          <Icon name="columns" :size="14" /> Split Preview
        </Button>
        <Button v-if="allowSourceMode" size="sm" :hierarchy="mode === 'source' ? 'primary' : 'secondary'" @click="mode = 'source'">
          <Icon name="code" :size="14" /> HTML Source
        </Button>
        <Badge tone="neutral">{{ value.length }} chars</Badge>
      </div>

      <div v-if="allowProfileSwitch" class="flex flex-wrap items-center gap-2 min-w-0">
        <span class="text-[11px] font-medium text-muted-foreground">Security Profile:</span>
        <RadioGroupField
          name="studio-owasp-profile"
          orientation="horizontal"
          :value="profile"
          :options="PROFILE_OPTIONS"
          @change="emit('profileChange', $event as RichTextProfile)"
        />
      </div>
    </div>

    <div :class="`grid grid-cols-1 gap-4 min-w-0 ${mode === 'split' ? 'lg:grid-cols-2' : ''}`">
      <Textarea
        v-if="mode === 'source'"
        id="studio-html-source"
        :value="value"
        :rows="14"
        mono
        aria-label="HTML Source Editor"
        @change="emit('change', $event)"
      />
      <RichTextEditor
        v-else
        id="studio-node-editor"
        :value="value"
        :profile="profile"
        :dark="dark"
        :dir="dir"
        :placeholder="placeholder"
        :height-px="280"
        @change="emit('change', $event)"
      />

      <HtmlPreviewFrame v-if="allowPreview && (mode === 'split' || mode === 'source')" :html="value" title="Live Sandboxed Preview" :height-px="320" />
    </div>
  </div>
</template>
