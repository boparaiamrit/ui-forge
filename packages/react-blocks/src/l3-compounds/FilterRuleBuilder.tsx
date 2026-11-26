import {
  addConditionToGroup,
  addSubGroup,
  countFilterConditions,
  describeFilterTree,
  FILTER_OPERATORS_BY_TYPE,
  removeFilterNode,
  updateCondition,
  updateGroup,
  type FilterConditionNode,
  type FilterFieldDef,
  type FilterGroupNode,
  type FilterOperator,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { Combobox } from '../l2-molecules/Combobox';
import { DatePicker } from '../l2-molecules/DatePicker';

export interface FilterRuleBuilderProps {
  tree: FilterGroupNode;
  fields: readonly FilterFieldDef[];
  maxDepth?: number;
  onChange: (next: FilterGroupNode) => void;
}

export function FilterRuleBuilder({
  tree,
  fields,
  maxDepth = 3,
  onChange,
}: FilterRuleBuilderProps) {
  const fieldOptions = fields.map((f) => ({ value: f.id, label: f.label }));

  const renderCondition = (cond: FilterConditionNode) => {
    const def = fields.find((f) => f.id === cond.field) ?? fields[0]!;
    const opOptions = FILTER_OPERATORS_BY_TYPE[def.type].map((o) => ({ value: o.value, label: o.label }));

    return (
      <div
        key={cond.id}
        data-rule-condition={cond.id}
        className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-2"
      >
        <div className="w-44">
          <Combobox
            ariaLabel="Rule field"
            clearable={false}
            value={cond.field}
            options={fieldOptions}
            onChange={(nextField) => onChange(updateCondition(tree, cond.id, { field: nextField }, fields))}
          />
        </div>
        <div className="w-36">
          <Combobox
            ariaLabel="Rule operator"
            clearable={false}
            value={cond.operator}
            options={opOptions}
            onChange={(nextOp) =>
              onChange(updateCondition(tree, cond.id, { operator: nextOp as FilterOperator }, fields))
            }
          />
        </div>
        {cond.operator !== 'is_empty' ? (
          <div className="min-w-[160px] flex-1">
            {def.type === 'enum' && def.options ? (
              <Combobox
                ariaLabel="Rule value"
                clearable={false}
                value={cond.value}
                options={def.options}
                onChange={(val) => onChange(updateCondition(tree, cond.id, { value: val }, fields))}
              />
            ) : def.type === 'date' ? (
              <DatePicker
                ariaLabel="Rule date value"
                value={cond.value}
                onChange={(val) => onChange(updateCondition(tree, cond.id, { value: val }, fields))}
              />
            ) : (
              <Input
                type={def.type === 'number' ? 'number' : 'text'}
                ariaLabel="Rule value"
                value={cond.value}
                placeholder="Enter value..."
                onChange={(val) => onChange(updateCondition(tree, cond.id, { value: val }, fields))}
              />
            )}
          </div>
        ) : null}
        <Button
          size="sm"
          hierarchy="tertiary"
          ariaLabel="Remove condition"
          onClick={() => onChange(removeFilterNode(tree, cond.id))}
        >
          <Icon name="trash" size={14} className="text-destructive" />
        </Button>
      </div>
    );
  };

  const renderGroup = (group: FilterGroupNode, depth: number) => (
    <div
      key={group.id}
      data-rule-group={group.id}
      className={`space-y-2.5 rounded-lg border p-3 ${
        depth === 1 ? 'border-border bg-surface-muted/30' : 'border-primary/30 bg-primary/5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            hierarchy={group.match === 'all' ? 'primary' : 'secondary'}
            onClick={() => onChange(updateGroup(tree, group.id, { match: 'all' }))}
          >
            Match ALL (AND)
          </Button>
          <Button
            size="sm"
            hierarchy={group.match === 'any' ? 'primary' : 'secondary'}
            onClick={() => onChange(updateGroup(tree, group.id, { match: 'any' }))}
          >
            Match ANY (OR)
          </Button>
          <Button
            size="sm"
            hierarchy={group.negate ? 'destructive' : 'tertiary'}
            onClick={() => onChange(updateGroup(tree, group.id, { negate: !group.negate }))}
          >
            {group.negate ? 'Exclude (NOT)' : 'Include'}
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" hierarchy="secondary" onClick={() => onChange(addConditionToGroup(tree, group.id, fields))}>
            <Icon name="plus" size={14} /> Add Condition
          </Button>
          {depth < maxDepth ? (
            <Button size="sm" hierarchy="secondary" onClick={() => onChange(addSubGroup(tree, group.id, fields, maxDepth))}>
              <Icon name="folder-plus" size={14} /> Add Group
            </Button>
          ) : null}
          {depth > 1 ? (
            <Button size="sm" hierarchy="tertiary" ariaLabel="Remove group" onClick={() => onChange(removeFilterNode(tree, group.id))}>
              <Icon name="trash" size={14} className="text-destructive" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        {group.children.map((child) =>
          child.kind === 'group' ? renderGroup(child, depth + 1) : renderCondition(child),
        )}
      </div>
    </div>
  );

  const summary = describeFilterTree(tree, fields);

  return (
    <div className="space-y-3" data-filter-rule-builder="true">
      {renderGroup(tree, 1)}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs">
        <span className="font-mono text-foreground">{summary || 'No active conditions'}</span>
        <Badge tone="primary">{countFilterConditions(tree)} condition(s)</Badge>
      </div>
    </div>
  );
}
