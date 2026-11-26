<script setup lang="ts">
import { computed } from 'vue';
import type { FormSectionSpec, LocaleCode, RemoteOption, RemotePageResult, ShowWhenSpec } from '@ui-forge/contracts';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Checkbox from '../l1-atoms/Checkbox.vue';
import Input from '../l1-atoms/Input.vue';
import Switch from '../l1-atoms/Switch.vue';
import Textarea from '../l1-atoms/Textarea.vue';
import CheckboxGroupField from '../l2-molecules/CheckboxGroupField.vue';
import ColorPicker from '../l2-molecules/ColorPicker.vue';
import Combobox from '../l2-molecules/Combobox.vue';
import DatePicker from '../l2-molecules/DatePicker.vue';
import DateRangePicker from '../l2-molecules/DateRangePicker.vue';
import FileUpload from '../l2-molecules/FileUpload.vue';
import FormField from '../l2-molecules/FormField.vue';
import InputOtp from '../l2-molecules/InputOtp.vue';
import PasswordInput from '../l2-molecules/PasswordInput.vue';
import PhoneInput from '../l2-molecules/PhoneInput.vue';
import RadioGroupField from '../l2-molecules/RadioGroupField.vue';
import RemoteCombobox from '../l2-molecules/RemoteCombobox.vue';
import RichTextEditor from '../l2-molecules/RichTextEditor.vue';
import SearchableMultiSelect from '../l2-molecules/SearchableMultiSelect.vue';
import Slider from '../l2-molecules/Slider.vue';
import TagInput from '../l2-molecules/TagInput.vue';
import TimePicker from '../l2-molecules/TimePicker.vue';

const props = withDefaults(
  defineProps<{
    section: FormSectionSpec;
    values: Record<string, unknown>;
    errors: Record<string, string>;
    timeZone?: string;
    locale?: LocaleCode;
    dark?: boolean;
    resolveRemote: (
      endpoint: string,
      args: { query: string; page: number; pageSize: number; signal: AbortSignal },
    ) => Promise<RemotePageResult>;
    resolveRemoteById?: (endpoint: string, value: string, signal: AbortSignal) => Promise<RemoteOption | null>;
    onUploadFile?: (endpoint: string, file: File) => Promise<{ fileId: string; fileName: string; sizeBytes: number }>;
  }>(),
  { timeZone: 'UTC', locale: 'en', dark: false },
);

const emit = defineEmits<{ fieldChange: [name: string, value: unknown] }>();

function matches(cond: ShowWhenSpec | undefined): boolean {
  if (!cond) return true;
  const actual = props.values[cond.field];
  if (Array.isArray(cond.equals)) return cond.equals.includes(String(actual ?? ''));
  return actual === cond.equals;
}

const visibleFields = computed(() => props.section.fields.filter((f) => matches(f.showWhen)));
function asStr(v: unknown): string { return v === undefined || v === null ? '' : String(v); }
function asStrArr(v: unknown): string[] { return Array.isArray(v) ? v.map(String) : []; }
function asNum(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback; }
function uploadForField(endpoint: string, file: File) {
  return props.onUploadFile
    ? props.onUploadFile(endpoint, file)
    : Promise.resolve({ fileId: file.name, fileName: file.name, sizeBytes: file.size });
}
</script>

<template>
  <CardSurface class-name="space-y-4">
    <div class="space-y-0.5">
      <h3 class="text-sm font-semibold text-foreground">{{ section.title }}</h3>
      <p v-if="section.description" class="text-xs text-muted-foreground">{{ section.description }}</p>
    </div>
    <div :class="`grid grid-cols-1 gap-4 ${section.columns === 2 ? 'sm:grid-cols-2' : ''}`">
      <template v-for="field in visibleFields" :key="field.name">
        <div
          v-if="field.control === 'switch'"
          :class="`flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3 py-2.5 ${field.colSpan === 2 && section.columns === 2 ? 'sm:col-span-2' : ''}`"
        >
          <div class="space-y-0.5">
            <div class="text-xs font-medium text-foreground">{{ field.label }}</div>
            <div v-if="field.helpText" class="text-[11px] text-muted-foreground">{{ field.helpText }}</div>
          </div>
          <Switch :id="`field-${field.name}`" :checked="Boolean(values[field.name])" :aria-label="field.label" @checked-change="emit('fieldChange', field.name, $event)" />
        </div>

        <div
          v-else-if="field.control === 'checkbox'"
          :class="`flex items-center gap-2.5 ${field.colSpan === 2 && section.columns === 2 ? 'sm:col-span-2' : ''}`"
        >
          <Checkbox :id="`field-${field.name}`" :checked="Boolean(values[field.name])" @checked-change="emit('fieldChange', field.name, $event)" />
          <label :for="`field-${field.name}`" class="text-xs font-medium text-foreground">{{ field.label }}</label>
        </div>

        <div v-else :class="field.colSpan === 2 && section.columns === 2 ? 'sm:col-span-2' : ''">
          <FormField :id="`field-${field.name}`" :label="field.label" :required="field.required" :help-text="field.helpText" :error="errors[field.name]">
            <RadioGroupField v-if="field.control === 'radio'" :name="field.name" :value="asStr(values[field.name])" :options="field.options ? field.options : []" @change="emit('fieldChange', field.name, $event)" />
            <CheckboxGroupField v-else-if="field.control === 'checkbox-group'" :values="asStrArr(values[field.name])" :options="field.options ? field.options : []" @change="emit('fieldChange', field.name, $event)" />
            <TagInput v-else-if="field.control === 'tags'" :id="`field-${field.name}`" :values="asStrArr(values[field.name])" :placeholder="field.placeholder" @change="emit('fieldChange', field.name, $event)" />
            <FileUpload v-else-if="field.control === 'file'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :accept="field.accept" :on-upload="(file) => uploadForField(field.uploadEndpoint ?? '/v1/uploads', file)" @change="emit('fieldChange', field.name, $event)" />
            <DatePicker v-else-if="field.control === 'date' || field.control === 'date-picker'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :placeholder="field.placeholder" :time-zone="timeZone" :locale="locale" @change="emit('fieldChange', field.name, $event)" />
            <DateRangePicker v-else-if="field.control === 'date-range'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :placeholder="field.placeholder" :time-zone="timeZone" :locale="locale" @change="emit('fieldChange', field.name, $event)" />
            <TimePicker v-else-if="field.control === 'time-picker'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :placeholder="field.placeholder" @change="emit('fieldChange', field.name, $event)" />
            <ColorPicker v-else-if="field.control === 'color'" :id="`field-${field.name}`" :value="asStr(values[field.name]) || '#1d4ed8'" @change="emit('fieldChange', field.name, $event)" />
            <PasswordInput v-else-if="field.control === 'password'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :placeholder="field.placeholder" :invalid="Boolean(errors[field.name])" @change="emit('fieldChange', field.name, $event)" />
            <PhoneInput v-else-if="field.control === 'phone'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :placeholder="field.placeholder" @change="emit('fieldChange', field.name, $event)" />
            <InputOtp v-else-if="field.control === 'otp'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :length="field.otpLength ?? 6" @change="emit('fieldChange', field.name, $event)" />
            <Slider v-else-if="field.control === 'slider'" :id="`field-${field.name}`" :value="asNum(values[field.name], field.min ?? 0)" :min="field.min ?? 0" :max="field.max ?? 100" :step="field.step ?? 1" :aria-label="field.label" @change="emit('fieldChange', field.name, $event)" />
            <SearchableMultiSelect v-else-if="field.control === 'multi-combobox'" :id="`field-${field.name}`" :aria-label="field.label" :placeholder="field.placeholder" :values="asStrArr(values[field.name])" :options="field.options ? field.options : []" @change="emit('fieldChange', field.name, $event)" />
            <Combobox v-else-if="field.control === 'combobox'" :id="`field-${field.name}`" :aria-label="field.label" :placeholder="field.placeholder" :value="asStr(values[field.name])" :options="field.options ? field.options : []" @change="emit('fieldChange', field.name, $event)" />
            <RemoteCombobox
              v-else-if="field.control === 'remote-combobox' && field.remoteSource"
              :id="`field-${field.name}`"
              :aria-label="field.label"
              :placeholder="field.placeholder"
              :search-placeholder="field.remoteSource.searchPlaceholder"
              :footer-action-label="field.remoteSource.footerActionLabel"
              :page-size="field.remoteSource.pageSize"
              :value="asStr(values[field.name])"
              :fetch-page="(args) => resolveRemote(field.remoteSource!.endpoint, args)"
              :resolve-option="resolveRemoteById ? (v, s) => resolveRemoteById!(field.remoteSource!.endpoint, v, s) : undefined"
              @change="emit('fieldChange', field.name, $event)"
            />
            <RichTextEditor v-else-if="field.control === 'rich-text'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :profile="field.editorProfile ?? 'rich'" :placeholder="field.placeholder" :dark="dark" @change="emit('fieldChange', field.name, $event)" />
            <Textarea v-else-if="field.control === 'textarea'" :id="`field-${field.name}`" :value="asStr(values[field.name])" :placeholder="field.placeholder" :invalid="Boolean(errors[field.name])" @change="emit('fieldChange', field.name, $event)" />
            <Input v-else :id="`field-${field.name}`" :type="field.control === 'email' || field.control === 'number' ? field.control : 'text'" :value="asStr(values[field.name])" :placeholder="field.placeholder" :invalid="Boolean(errors[field.name])" @change="emit('fieldChange', field.name, $event)" />
          </FormField>
        </div>
      </template>
    </div>
  </CardSurface>
</template>
