import type { ActionSpec, RoleProfile } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { ActionBar } from '../l2-molecules/ActionBar';

export interface TableBulkBarProps {
  selectedCount: number;
  actions: readonly ActionSpec[];
  role?: RoleProfile;
  onAction: (action: ActionSpec) => void;
  onClear: () => void;
}

export function TableBulkBar({ selectedCount, actions, role = 'admin', onAction, onClear }: TableBulkBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/25 bg-primary/5 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <Badge tone="primary">{selectedCount} selected</Badge>
        <Button size="sm" hierarchy="tertiary" onClick={onClear}>
          Clear selection
        </Button>
      </div>
      <ActionBar compact role={role} actions={actions} onTrigger={onAction} />
    </div>
  );
}
