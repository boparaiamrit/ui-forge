<script setup lang="ts">
import { computed } from 'vue';
import {
  DEFAULT_THEME_CONFIG,
  resolveThemeVariables,
  THEME_PRESETS,
  type ThemeConfig,
  type ThemeDensity,
  type ThemeMode,
  type ThemePresetId,
  type ThemeRadius,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import ColorPicker from '../l2-molecules/ColorPicker.vue';
import ModalDialog from '../l2-molecules/ModalDialog.vue';
import RadioGroupField from '../l2-molecules/RadioGroupField.vue';

const props = defineProps<{
  open: boolean;
  config: ThemeConfig;
}>();

const emit = defineEmits<{
  close: [];
  change: [next: ThemeConfig];
}>();

const MODE_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];
const RADIUS_OPTIONS = [
  { value: 'sharp', label: 'Sharp' },
  { value: 'default', label: 'Default' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'pill', label: 'Pill' },
];
const DENSITY_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
];

const preview = computed(() => resolveThemeVariables(props.config, false));
const activeHex = computed(() => props.config.customPrimaryHex ?? preview.value.vars['--hf-primary'] ?? '#1d4ed8');
</script>

<template>
  <ModalDialog
    :open="open"
    title="Theme & Token Engine"
    description="Live semantic CSS token customizer with WCAG 2.1 contrast calculation (Navree-aligned)."
    width="md"
    @close="emit('close')"
  >
    <div class="space-y-4">
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-foreground">Brand Preset</span>
          <Badge :tone="preview.accentContrast >= 4.5 ? 'good' : 'warn'">Contrast {{ preview.accentContrast }}:1</Badge>
        </div>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            v-for="preset in THEME_PRESETS"
            :key="preset.id"
            type="button"
            :data-theme-preset-btn="preset.id"
            :class="`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
              config.preset === preset.id && !config.customPrimaryHex
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-surface text-foreground hover:bg-surface-muted'
            }`"
            @click="emit('change', { ...config, preset: preset.id as ThemePresetId, customPrimaryHex: undefined })"
          >
            <span class="h-3.5 w-3.5 rounded-full shrink-0" :style="{ backgroundColor: preset.swatch }" />
            <span class="truncate">{{ preset.label }}</span>
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <span class="text-xs font-semibold text-foreground">Custom Primary Accent</span>
        <ColorPicker id="theme-custom-accent" :value="activeHex" @change="emit('change', { ...config, customPrimaryHex: $event })" />
      </div>

      <div class="space-y-1.5">
        <span class="text-xs font-semibold text-foreground">Appearance Mode</span>
        <RadioGroupField name="theme-mode" orientation="horizontal" :value="config.mode" :options="MODE_OPTIONS" @change="emit('change', { ...config, mode: $event as ThemeMode })" />
      </div>

      <div class="space-y-1.5">
        <span class="text-xs font-semibold text-foreground">Corner Radius</span>
        <RadioGroupField name="theme-radius" orientation="horizontal" :value="config.radius" :options="RADIUS_OPTIONS" @change="emit('change', { ...config, radius: $event as ThemeRadius })" />
      </div>

      <div class="space-y-1.5">
        <span class="text-xs font-semibold text-foreground">Control Density</span>
        <RadioGroupField name="theme-density" orientation="horizontal" :value="config.density" :options="DENSITY_OPTIONS" @change="emit('change', { ...config, density: $event as ThemeDensity })" />
      </div>
    </div>

    <template #footer>
      <Button hierarchy="tertiary" @click="emit('change', { ...DEFAULT_THEME_CONFIG })">Reset Defaults</Button>
      <Button hierarchy="primary" @click="emit('close')">Done</Button>
    </template>
  </ModalDialog>
</template>
