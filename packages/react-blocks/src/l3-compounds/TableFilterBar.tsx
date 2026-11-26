import type { LocaleCode, RemoteOption, RemotePageResult, TableFilterSpec } from '@ui-forge/contracts';
import { CheckboxGroupField } from '../l2-molecules/CheckboxGroupField';
import { Combobox } from '../l2-molecules/Combobox';
import { DateRangePicker } from '../l2-molecules/DateRangePicker';
import { RadioGroupField } from '../l2-molecules/RadioGroupField';
import { RemoteCombobox } from '../l2-molecules/RemoteCombobox';
import { SearchableMultiSelect } from '../l2-molecules/SearchableMultiSelect';

export interface TableFilterBarProps {
  filters: readonly TableFilterSpec[];
  values: Record<string, string | string[]>;
  timeZone?: string;
  locale?: LocaleCode;
  resolveRemote: (
    endpoint: string,
    args: { query: string; page: number; pageSize: number; signal: AbortSignal },
  ) => Promise<RemotePageResult>;
  resolveRemoteById?: (endpoint: string, value: string, signal: AbortSignal) => Promise<RemoteOption | null>;
  onFilterChange: (filterId: string, value: string | string[]) => void;
}

export function TableFilterBar({
  filters,
  values,
  timeZone = 'UTC',
  locale = 'en',
  resolveRemote,
  resolveRemoteById,
  onFilterChange,
}: TableFilterBarProps) {
  if (filters.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {filters.map((filter) => {
        const current = values[filter.id];
        if (filter.control === 'radio') {
          const val = typeof current === 'string' && current ? current : 'all';
          return (
            <div key={filter.id} className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">{filter.label}:</span>
              <RadioGroupField
                name={`filter-${filter.id}`}
                orientation="horizontal"
                value={val}
                options={filter.options ? filter.options : []}
                onChange={(next) => onFilterChange(filter.id, next)}
              />
            </div>
          );
        }

        if (filter.control === 'date-range') {
          const val = typeof current === 'string' ? current : '';
          return (
            <DateRangePicker
              key={filter.id}
              id={`filter-${filter.id}`}
              label={filter.label}
              value={val}
              timeZone={timeZone}
              locale={locale}
              onChange={(next) => onFilterChange(filter.id, next)}
            />
          );
        }

        if (filter.control === 'multi-combobox') {
          const arrVal = Array.isArray(current) ? current : [];
          return (
            <div key={filter.id} className="w-56">
              <SearchableMultiSelect
                ariaLabel={filter.label}
                placeholder={`Filter ${filter.label}`}
                values={arrVal}
                options={filter.options ? filter.options : []}
                onChange={(next) => onFilterChange(filter.id, next)}
              />
            </div>
          );
        }

        if (filter.control === 'combobox') {
          const val = typeof current === 'string' ? current : '';
          return (
            <div key={filter.id} className="w-48">
              <Combobox
                ariaLabel={filter.label}
                placeholder={`Filter ${filter.label}`}
                value={val}
                options={filter.options ? filter.options : []}
                onChange={(next) => onFilterChange(filter.id, next)}
              />
            </div>
          );
        }

        if (filter.control === 'remote-combobox' && filter.remoteSource) {
          const val = typeof current === 'string' ? current : '';
          const endpoint = filter.remoteSource.endpoint;
          return (
            <div key={filter.id} className="w-56">
              <RemoteCombobox
                ariaLabel={filter.label}
                placeholder={`Filter ${filter.label}...`}
                pageSize={filter.remoteSource.pageSize}
                value={val}
                fetchPage={(args) => resolveRemote(endpoint, args)}
                resolveOption={
                  resolveRemoteById ? (v, s) => resolveRemoteById(endpoint, v, s) : undefined
                }
                onChange={(next) => onFilterChange(filter.id, next)}
              />
            </div>
          );
        }

        const arrVal = Array.isArray(current) ? current : [];
        return (
          <CheckboxGroupField
            key={filter.id}
            values={arrVal}
            options={filter.options ? filter.options : []}
            onChange={(next) => onFilterChange(filter.id, next)}
          />
        );
      })}
    </div>
  );
}
