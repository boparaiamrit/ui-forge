import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buildQueryKey,
  emitToast,
  executeMutation,
  executeQuery,
  fetchRemoteOptions,
  FieldValidationError,
  hasPermission,
  resolveRemoteOption,
  uploadMultipartFile,
  type LocaleCode,
  type RoleProfile,
  type ShowWhenSpec,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Skeleton } from '../l1-atoms/Skeleton';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { FormSection } from '../l3-compounds/FormSection';

export type FormSpec = Extract<WidgetSpec, { type: 'form' }>;

export interface FormWidgetProps {
  spec: FormSpec;
  workspaceId: string;
  role?: RoleProfile;
  timeZone?: string;
  locale?: LocaleCode;
  dark?: boolean;
  onSubmitted?: () => void;
  onCancel?: () => void;
}

function buildInitialValues(spec: FormSpec): Record<string, unknown> {
  const init: Record<string, unknown> = {};
  for (const sec of spec.sections) {
    for (const field of sec.fields) {
      if (field.defaultValue !== undefined) init[field.name] = field.defaultValue;
      else if (field.control === 'checkbox-group' || field.control === 'tags' || field.control === 'multi-combobox') init[field.name] = [];
      else if (field.control === 'checkbox' || field.control === 'switch') init[field.name] = false;
      else if (field.control === 'slider') init[field.name] = field.min ?? 0;
      else init[field.name] = '';
    }
  }
  return init;
}

function isFieldVisible(cond: ShowWhenSpec | undefined, values: Record<string, unknown>): boolean {
  if (!cond) return true;
  const actual = values[cond.field];
  if (Array.isArray(cond.equals)) return cond.equals.includes(String(actual ?? ''));
  return actual === cond.equals;
}

export function FormWidget({
  spec,
  workspaceId,
  role = 'admin',
  timeZone = 'UTC',
  locale = 'en',
  dark = false,
  onSubmitted,
  onCancel,
}: FormWidgetProps) {
  const queryClient = useQueryClient();
  const [values, setValues] = React.useState<Record<string, unknown>>(() => buildInitialValues(spec));
  const [dirty, setDirty] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [topError, setTopError] = React.useState('');

  const initialQuery = useQuery({
    enabled: Boolean(spec.initialDataSource),
    queryKey: buildQueryKey(spec.initialDataSource?.queryKey ?? ['form-init', spec.id], workspaceId),
    staleTime: spec.initialDataSource?.staleTimeMs ?? 30_000,
    queryFn: ({ signal }) =>
      executeQuery<Record<string, unknown>>({
        endpoint: spec.initialDataSource!.endpoint,
        workspaceId,
        signal,
      }),
  });

  React.useEffect(() => {
    if (initialQuery.data) {
      setValues((prev) => ({ ...prev, ...initialQuery.data }));
      setDirty(false);
    }
  }, [initialQuery.data]);

  const allowed = hasPermission(spec.permission, role);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      executeMutation({
        endpoint: spec.mutation.endpoint,
        method: spec.mutation.method,
        workspaceId,
        payload,
      }),
    onSuccess: async (res) => {
      setTopError('');
      setDirty(false);
      for (const key of spec.mutation.invalidateKeys) {
        await queryClient.invalidateQueries({ queryKey: key });
      }
      emitToast({ tone: 'good', title: 'Saved', description: res.message });
      onSubmitted?.();
    },
    onError: (err) => {
      if (err instanceof FieldValidationError) {
        setErrors(err.fieldErrors);
        setTopError(err.message);
      } else {
        setTopError(err.message);
      }
    },
  });

  if (spec.initialDataSource && initialQuery.isPending) {
    return <Skeleton variant="form" />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowed) return;
    const nextErrors: Record<string, string> = {};
    for (const sec of spec.sections) {
      for (const field of sec.fields) {
        if (!isFieldVisible(field.showWhen, values)) continue;
        const val = values[field.name];
        if (field.required) {
          const empty =
            val === undefined ||
            val === null ||
            (typeof val === 'string' && val.trim() === '') ||
            (Array.isArray(val) && val.length === 0);
          if (empty) nextErrors[field.name] = `${field.label} is required.`;
        }
        if (field.control === 'email' && typeof val === 'string' && val.trim() && !val.includes('@')) {
          nextErrors[field.name] = 'Enter a valid email address.';
        }
      }
    }
    setErrors(nextErrors);
    setTopError('');
    if (Object.keys(nextErrors).length > 0) return;
    mutation.mutate(values);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {spec.title ? (
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">{spec.title}</h2>
            {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
          </div>
          {dirty ? <Badge tone="warn">Unsaved edits</Badge> : null}
        </div>
      ) : null}

      {topError ? <ErrorCard title="Validation Error" message={topError} widgetId={spec.id} /> : null}

      {spec.sections.map((section) => (
        <FormSection
          key={section.id}
          section={section}
          values={values}
          errors={errors}
          timeZone={timeZone}
          locale={locale}
          dark={dark}
          resolveRemote={(endpoint, args) => fetchRemoteOptions({ endpoint, workspaceId, ...args })}
          resolveRemoteById={(endpoint, val, signal) => resolveRemoteOption({ endpoint, value: val, workspaceId, signal })}
          onUploadFile={(endpoint, file) => uploadMultipartFile({ endpoint, file, workspaceId })}
          onFieldChange={(name, value) => {
            setValues((prev) => ({ ...prev, [name]: value }));
            setDirty(true);
            setErrors((prev) => {
              const next = { ...prev };
              delete next[name];
              return next;
            });
          }}
        />
      ))}

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel ? (
          <Button hierarchy="tertiary" onClick={onCancel}>
            {spec.cancelLabel}
          </Button>
        ) : null}
        <Button type="submit" hierarchy="primary" disabled={!allowed} loading={mutation.isPending}>
          {spec.submitLabel}
        </Button>
      </div>
    </form>
  );
}
