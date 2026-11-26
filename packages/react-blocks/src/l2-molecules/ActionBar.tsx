import { hasPermission, type ActionSpec, type RoleProfile } from '@ui-forge/contracts';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface ActionBarProps {
  actions: readonly ActionSpec[];
  compact?: boolean;
  role?: RoleProfile;
  onTrigger: (action: ActionSpec) => void;
}

export function ActionBar({ actions, compact = false, role = 'admin', onTrigger }: ActionBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((action) => {
        const allowed = hasPermission(action.permission, role);
        return (
          <span key={action.id} title={!allowed ? `Requires ${action.permission} permission` : undefined}>
            <Button
              hierarchy={action.hierarchy}
              size={compact ? 'sm' : 'md'}
              disabled={!allowed}
              onClick={() => onTrigger(action)}
            >
              {!allowed ? <Icon name="lock" size={13} /> : null}
              {action.label}
            </Button>
          </span>
        );
      })}
    </div>
  );
}
