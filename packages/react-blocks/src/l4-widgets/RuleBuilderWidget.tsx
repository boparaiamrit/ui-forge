import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  createDefaultFilterTree,
  describeFilterTree,
  emitToast,
  executeMutation,
  hasPermission,
  type FilterGroupNode,
  type RoleProfile,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { FilterRuleBuilder } from '../l3-compounds/FilterRuleBuilder';

export type RuleBuilderWidgetSpec = Extract<WidgetSpec, { type: 'rule-builder' }>;

export interface RuleBuilderWidgetProps {
  spec: RuleBuilderWidgetSpec;
  workspaceId: string;
  role?: RoleProfile;
  onSaved?: () => void;
}

export function RuleBuilderWidget({
  spec,
  workspaceId,
  role = 'admin',
  onSaved,
}: RuleBuilderWidgetProps) {
  const [tree, setTree] = React.useState<FilterGroupNode>(() => createDefaultFilterTree(spec.fields));
  const allowed = hasPermission(spec.permission, role);

  const mutation = useMutation({
    mutationFn: () =>
      executeMutation({
        endpoint: spec.mutation?.endpoint ?? '/v1/studio/rules',
        method: spec.mutation?.method ?? 'POST',
        workspaceId,
        payload: { tree, summary: describeFilterTree(tree, spec.fields) },
      }),
    onSuccess: (res) => {
      emitToast({ tone: 'good', title: 'Rules saved', description: res.message });
      onSaved?.();
    },
    onError: (err) => {
      emitToast({ tone: 'danger', title: 'Rule save failed', description: err.message });
    },
  });

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        {spec.mutation ? (
          <Button
            size="sm"
            hierarchy="primary"
            disabled={!allowed}
            loading={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {spec.submitLabel}
          </Button>
        ) : null}
      </div>

      <FilterRuleBuilder tree={tree} fields={spec.fields} onChange={setTree} />
    </CardSurface>
  );
}
