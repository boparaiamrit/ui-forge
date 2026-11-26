<script setup lang="ts">
import type { LocaleCode, RemoteOption, RemotePageResult, TableFilterSpec } from '@ui-forge/contracts';
import CheckboxGroupField from '../l2-molecules/CheckboxGroupField.vue';
import Combobox from '../l2-molecules/Combobox.vue';
import DateRangePicker from '../l2-molecules/DateRangePicker.vue';
import RadioGroupField from '../l2-molecules/RadioGroupField.vue';
import RemoteCombobox from '../l2-molecules/RemoteCombobox.vue';
import SearchableMultiSelect from '../l2-molecules/SearchableMultiSelect.vue';

withDefaults(
  defineProps<{
    filters: readonly TableFilterSpec[];
    values: Record<string, string | string[]>;
    timeZone?: string;
    locale?: LocaleCode;
    resolveRemote: (
      endpoint: string,
      args: { query: string; page: number; pageSize: number; signal: AbortSignal },
    ) => Promise<RemotePageResult>;
    resolveRemoteById?: (endpoint: string, value: string, signal: AbortSignal) => Promise<RemoteOption | null>;
  }>(),
  { timeZone: 'UTC', locale: 'en' },
);

const emit = defineEmits<{ filterChange: [filterId: string, value: string | string[]] }>();

function strVal(v: string | string[] | undefined, fallback = ''): string {
  return typeof v === 'string' && v ? v : fallback;
}
function arrVal(v: string | string[] | undefined): string[] {
  return Array.isArray(v) ? v : [];
}
</script>

<template>
  <div v-if="filters.length > 0" class="flex flex-wrap items-center gap-3">
    <template v-for="filter in filters" :key="filter.id">
      <div v-if="filter.control === 'radio'" class="flex items-center gap-2">
        <span class="text-xs font-medium text-muted-foreground">{{ filter.label }}:</span>
        <RadioGroupField :name="`filter-${filter.id}`" orientation="horizontal" :value="strVal(values[filter.id], 'all')" :options="filter.options ? filter.options : []" @change="emit('filterChange', filter.id, $event)" />
      </div>

      <DateRangePicker
        v-else-if="filter.control === 'date-range'"
        :id="`filter-${filter.id}`"
        :label="filter.label"
        :value="strVal(values[filter.id])"
        :time-zone="timeZone"
        :locale="locale"
        @change="emit('filterChange', filter.id, $event)"
      />

      <div v-else-if="filter.control === 'multi-combobox'" class="w-56">
        <SearchableMultiSelect :aria-label="filter.label" :placeholder="`Filter ${filter.label}`" :values="arrVal(values[filter.id])" :options="filter.options ? filter.options : []" @change="emit('filterChange', filter.id, $event)" />
      </div>

      <div v-else-if="filter.control === 'combobox'" class="w-48">
        <Combobox :aria-label="filter.label" :placeholder="`Filter ${filter.label}`" :value="strVal(values[filter.id])" :options="filter.options ? filter.options : []" @change="emit('filterChange', filter.id, $event)" />
      </div>

      <div v-else-if="filter.control === 'remote-combobox' && filter.remoteSource" class="w-56">
        <RemoteCombobox
          :aria-label="filter.label"
          :placeholder="`Filter ${filter.label}...`"
          :page-size="filter.remoteSource.pageSize"
          :value="strVal(values[filter.id])"
          :fetch-page="(args) => resolveRemote(filter.remoteSource!.endpoint, args)"
          :resolve-option="resolveRemoteById ? (v, s) => resolveRemoteById!(filter.remoteSource!.endpoint, v, s) : undefined"
          @change="emit('filterChange', filter.id, $event)"
        />
      </div>

      <CheckboxGroupField v-else :values="arrVal(values[filter.id])" :options="filter.options ? filter.options : []" @change="emit('filterChange', filter.id, $event)" />
    </template>
  </div>
</template>
