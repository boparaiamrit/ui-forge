import type { FormSectionSpec, LocaleCode, RemoteOption, RemotePageResult, ShowWhenSpec } from '@ui-forge/contracts';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Checkbox } from '../l1-atoms/Checkbox';
import { Input } from '../l1-atoms/Input';
import { Switch } from '../l1-atoms/Switch';
import { Textarea } from '../l1-atoms/Textarea';
import { CheckboxGroupField } from '../l2-molecules/CheckboxGroupField';
import { ColorPicker } from '../l2-molecules/ColorPicker';
import { Combobox } from '../l2-molecules/Combobox';
import { DatePicker } from '../l2-molecules/DatePicker';
import { DateRangePicker } from '../l2-molecules/DateRangePicker';
import { FileUpload } from '../l2-molecules/FileUpload';
import { FormField } from '../l2-molecules/FormField';
import { InputOtp } from '../l2-molecules/InputOtp';
import { PasswordInput } from '../l2-molecules/PasswordInput';
import { PhoneInput } from '../l2-molecules/PhoneInput';
import { RadioGroupField } from '../l2-molecules/RadioGroupField';
import { RemoteCombobox } from '../l2-molecules/RemoteCombobox';
import { RichTextEditor } from '../l2-molecules/RichTextEditor';
import { SearchableMultiSelect } from '../l2-molecules/SearchableMultiSelect';
import { Slider } from '../l2-molecules/Slider';
import { TagInput } from '../l2-molecules/TagInput';
import { TimePicker } from '../l2-molecules/TimePicker';

export interface FormSectionProps {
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
  onFieldChange: (name: string, value: unknown) => void;
}

function matchesCondition(cond: ShowWhenSpec | undefined, values: Record<string, unknown>): boolean {
  if (!cond) return true;
  const actual = values[cond.field];
  if (Array.isArray(cond.equals)) return cond.equals.includes(String(actual ?? ''));
  return actual === cond.equals;
}

export function FormSection({
  section,
  values,
  errors,
  timeZone = 'UTC',
  locale = 'en',
  dark = false,
  resolveRemote,
  resolveRemoteById,
  onUploadFile,
  onFieldChange,
}: FormSectionProps) {
  const visibleFields = section.fields.filter((f) => matchesCondition(f.showWhen, values));

  return (
    <CardSurface className="space-y-4">
      <div className="space-y-0.5">
        <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
        {section.description ? <p className="text-xs text-muted-foreground">{section.description}</p> : null}
      </div>
      <div className={`grid grid-cols-1 gap-4 ${section.columns === 2 ? 'sm:grid-cols-2' : ''}`}>
        {visibleFields.map((field) => {
          const val = values[field.name];
          const err = errors[field.name];
          const spanClass = field.colSpan === 2 && section.columns === 2 ? 'sm:col-span-2' : '';

          if (field.control === 'switch') {
            return (
              <div
                key={field.name}
                className={`flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3 py-2.5 ${spanClass}`}
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-foreground">{field.label}</div>
                  {field.helpText ? <div className="text-[11px] text-muted-foreground">{field.helpText}</div> : null}
                </div>
                <Switch
                  id={`field-${field.name}`}
                  checked={Boolean(val)}
                  ariaLabel={field.label}
                  onCheckedChange={(next) => onFieldChange(field.name, next)}
                />
              </div>
            );
          }

          if (field.control === 'checkbox') {
            return (
              <div key={field.name} className={`flex items-center gap-2.5 ${spanClass}`}>
                <Checkbox
                  id={`field-${field.name}`}
                  checked={Boolean(val)}
                  onCheckedChange={(next) => onFieldChange(field.name, next)}
                />
                <label htmlFor={`field-${field.name}`} className="text-xs font-medium text-foreground">
                  {field.label}
                </label>
              </div>
            );
          }

          return (
            <div key={field.name} className={spanClass}>
              <FormField id={`field-${field.name}`} label={field.label} required={field.required} helpText={field.helpText} error={err}>
                {field.control === 'radio' ? (
                  <RadioGroupField
                    name={field.name}
                    value={String(val ?? '')}
                    options={field.options ? field.options : []}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'checkbox-group' ? (
                  <CheckboxGroupField
                    values={Array.isArray(val) ? val.map(String) : []}
                    options={field.options ? field.options : []}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'tags' ? (
                  <TagInput
                    id={`field-${field.name}`}
                    values={Array.isArray(val) ? val.map(String) : []}
                    placeholder={field.placeholder}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'file' ? (
                  <FileUpload
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    accept={field.accept}
                    onUpload={(file) =>
                      onUploadFile
                        ? onUploadFile(field.uploadEndpoint ?? '/v1/uploads', file)
                        : Promise.resolve({ fileId: file.name, fileName: file.name, sizeBytes: file.size })
                    }
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'date' || field.control === 'date-picker' ? (
                  <DatePicker
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    timeZone={timeZone}
                    locale={locale}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'date-range' ? (
                  <DateRangePicker
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    timeZone={timeZone}
                    locale={locale}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'time-picker' ? (
                  <TimePicker
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'color' ? (
                  <ColorPicker
                    id={`field-${field.name}`}
                    value={String(val ?? '#1d4ed8')}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'password' ? (
                  <PasswordInput
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    invalid={Boolean(err)}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'phone' ? (
                  <PhoneInput
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'otp' ? (
                  <InputOtp
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    length={field.otpLength ?? 6}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'slider' ? (
                  <Slider
                    id={`field-${field.name}`}
                    value={Number(val ?? field.min ?? 0)}
                    min={field.min ?? 0}
                    max={field.max ?? 100}
                    step={field.step ?? 1}
                    ariaLabel={field.label}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'multi-combobox' ? (
                  <SearchableMultiSelect
                    id={`field-${field.name}`}
                    ariaLabel={field.label}
                    placeholder={field.placeholder}
                    values={Array.isArray(val) ? val.map(String) : []}
                    options={field.options ? field.options : []}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'combobox' ? (
                  <Combobox
                    id={`field-${field.name}`}
                    ariaLabel={field.label}
                    placeholder={field.placeholder}
                    value={String(val ?? '')}
                    options={field.options ? field.options : []}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'remote-combobox' && field.remoteSource ? (
                  <RemoteCombobox
                    id={`field-${field.name}`}
                    ariaLabel={field.label}
                    placeholder={field.placeholder}
                    searchPlaceholder={field.remoteSource.searchPlaceholder}
                    footerActionLabel={field.remoteSource.footerActionLabel}
                    pageSize={field.remoteSource.pageSize}
                    value={String(val ?? '')}
                    fetchPage={(args) => resolveRemote(field.remoteSource!.endpoint, args)}
                    resolveOption={
                      resolveRemoteById ? (v, s) => resolveRemoteById(field.remoteSource!.endpoint, v, s) : undefined
                    }
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'rich-text' ? (
                  <RichTextEditor
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    profile={field.editorProfile ?? 'rich'}
                    placeholder={field.placeholder}
                    dark={dark}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : field.control === 'textarea' ? (
                  <Textarea
                    id={`field-${field.name}`}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    invalid={Boolean(err)}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                ) : (
                  <Input
                    id={`field-${field.name}`}
                    type={field.control === 'email' || field.control === 'number' ? field.control : 'text'}
                    value={String(val ?? '')}
                    placeholder={field.placeholder}
                    invalid={Boolean(err)}
                    onChange={(next) => onFieldChange(field.name, next)}
                  />
                )}
              </FormField>
            </div>
          );
        })}
      </div>
    </CardSurface>
  );
}
