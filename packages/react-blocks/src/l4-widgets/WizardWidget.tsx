import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  emitToast,
  executeMutation,
  fetchRemoteOptions,
  FieldValidationError,
  hasPermission,
  resolveRemoteOption,
  uploadMultipartFile,
  type RoleProfile,
  type ShowWhenSpec,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Icon } from '../l1-atoms/Icon';
import { ErrorCard } from '../l2-molecules/ErrorCard';
import { FormSection } from '../l3-compounds/FormSection';

export type WizardSpec = Extract<WidgetSpec, { type: 'wizard' }>;

export interface WizardWidgetProps {
  spec: WizardSpec;
  workspaceId: string;
  role?: RoleProfile;
  onSubmitted?: () => void;
}

function initValues(spec: WizardSpec): Record<string, unknown> {
  const init: Record<string, unknown> = {};
  for (const step of spec.steps) {
    for (const f of step.section.fields) {
      if (f.defaultValue !== undefined) init[f.name] = f.defaultValue;
      else if (f.control === 'checkbox-group' || f.control === 'tags') init[f.name] = [];
      else if (f.control === 'checkbox' || f.control === 'switch') init[f.name] = false;
      else init[f.name] = '';
    }
  }
  return init;
}

function isVisible(cond: ShowWhenSpec | undefined, values: Record<string, unknown>): boolean {
  if (!cond) return true;
  const actual = values[cond.field];
  if (Array.isArray(cond.equals)) return cond.equals.includes(String(actual ?? ''));
  return actual === cond.equals;
}

export function WizardWidget({ spec, workspaceId, role = 'admin', onSubmitted }: WizardWidgetProps) {
  const queryClient = useQueryClient();
  const [stepIdx, setStepIdx] = React.useState(0);
  const [values, setValues] = React.useState<Record<string, unknown>>(() => initValues(spec));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [topError, setTopError] = React.useState('');

  const allowed = hasPermission(spec.permission, role);
  const currentStep = spec.steps[stepIdx]!;
  const isLast = stepIdx === spec.steps.length - 1;

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      executeMutation({
        endpoint: spec.mutation.endpoint,
        method: spec.mutation.method,
        workspaceId,
        payload,
      }),
    onSuccess: async (res) => {
      for (const key of spec.mutation.invalidateKeys) {
        await queryClient.invalidateQueries({ queryKey: key });
      }
      emitToast({ tone: 'good', title: 'Wizard completed', description: res.message });
      setStepIdx(0);
      setValues(initValues(spec));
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

  const validateCurrentStep = () => {
    const next: Record<string, string> = {};
    for (const f of currentStep.section.fields) {
      if (!isVisible(f.showWhen, values)) continue;
      const val = values[f.name];
      if (f.required) {
        const empty =
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim() === '') ||
          (Array.isArray(val) && val.length === 0);
        if (empty) next[f.name] = `${f.label} is required.`;
      }
    }
    setErrors(next);
    setTopError('');
    return Object.keys(next).length === 0;
  };

  return (
    <div className="space-y-4">
      {spec.title ? <h2 className="text-sm font-semibold text-foreground">{spec.title}</h2> : null}
      <CardSurface className="flex flex-wrap items-center gap-3">
        {spec.steps.map((s, idx) => (
          <div key={s.id} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${idx < stepIdx ? 'bg-emerald-600 text-white' : idx === stepIdx ? 'bg-primary text-primary-foreground' : 'bg-surface-muted text-muted-foreground'}`}
            >
              {idx < stepIdx ? <Icon name="check" size={14} /> : idx + 1}
            </span>
            <span className={`text-xs font-medium ${idx === stepIdx ? 'text-foreground' : 'text-muted-foreground'}`}>
              {s.title}
            </span>
            {idx < spec.steps.length - 1 ? <Badge tone="neutral">→</Badge> : null}
          </div>
        ))}
      </CardSurface>

      {topError ? <ErrorCard title="Wizard Error" message={topError} widgetId={spec.id} /> : null}

      <FormSection
        section={currentStep.section}
        values={values}
        errors={errors}
        resolveRemote={(endpoint, args) => fetchRemoteOptions({ endpoint, workspaceId, ...args })}
        resolveRemoteById={(endpoint, val, signal) => resolveRemoteOption({ endpoint, value: val, workspaceId, signal })}
        onUploadFile={(endpoint, file) => uploadMultipartFile({ endpoint, file, workspaceId })}
        onFieldChange={(name, value) => {
          setValues((prev) => ({ ...prev, [name]: value }));
          setErrors((prev) => {
            const next = { ...prev };
            delete next[name];
            return next;
          });
        }}
      />

      <div className="flex items-center justify-between">
        <Button hierarchy="secondary" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>
          Back
        </Button>
        {isLast ? (
          <Button
            hierarchy="primary"
            disabled={!allowed}
            loading={mutation.isPending}
            onClick={() => {
              if (validateCurrentStep()) mutation.mutate(values);
            }}
          >
            {spec.submitLabel}
          </Button>
        ) : (
          <Button
            hierarchy="primary"
            onClick={() => {
              if (validateCurrentStep()) setStepIdx((i) => i + 1);
            }}
          >
            Next Step
          </Button>
        )}
      </div>
    </div>
  );
}
