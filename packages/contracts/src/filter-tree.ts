/**
 * L0 — Nested Boolean Filter Rule Tree Engine
 *
 * Pure immutable AST and reducers for dynamic group/segmentation rules,
 * ESA Search & Remediate rules, and report filters.
 */

export type FilterOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'in'
  | 'gt'
  | 'lt'
  | 'is_empty';

export interface FilterFieldDef {
  id: string;
  label: string;
  type: 'text' | 'number' | 'enum' | 'date';
  options?: { value: string; label: string }[];
}

export interface FilterConditionNode {
  id: string;
  kind: 'condition';
  field: string;
  operator: FilterOperator;
  value: string;
}

export interface FilterGroupNode {
  id: string;
  kind: 'group';
  match: 'all' | 'any';
  negate: boolean;
  children: FilterNode[];
}

export type FilterNode = FilterConditionNode | FilterGroupNode;

export const FILTER_OPERATORS_BY_TYPE: Record<FilterFieldDef['type'], readonly { value: FilterOperator; label: string }[]> = {
  text: [
    { value: 'equals', label: 'equals' },
    { value: 'not_equals', label: 'does not equal' },
    { value: 'contains', label: 'contains' },
    { value: 'is_empty', label: 'is empty' },
  ],
  number: [
    { value: 'equals', label: '=' },
    { value: 'gt', label: '>' },
    { value: 'lt', label: '<' },
  ],
  enum: [
    { value: 'equals', label: 'is' },
    { value: 'not_equals', label: 'is not' },
    { value: 'in', label: 'is one of' },
  ],
  date: [
    { value: 'equals', label: 'on' },
    { value: 'gt', label: 'after' },
    { value: 'lt', label: 'before' },
  ],
};

let seq = 1;
function nextRuleId(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq.toString(36)}`;
}

export function createCondition(fields: readonly FilterFieldDef[], fieldId?: string): FilterConditionNode {
  const def = fields.find((f) => f.id === fieldId) ?? fields[0] ?? { id: 'field', label: 'Field', type: 'text' as const };
  const ops = FILTER_OPERATORS_BY_TYPE[def.type];
  return {
    id: nextRuleId('cond'),
    kind: 'condition',
    field: def.id,
    operator: ops[0]?.value ?? 'equals',
    value: def.options?.[0]?.value ?? '',
  };
}

export function createDefaultFilterTree(fields: readonly FilterFieldDef[]): FilterGroupNode {
  return {
    id: 'root-group',
    kind: 'group',
    match: 'all',
    negate: false,
    children: [createCondition(fields)],
  };
}

function mapGroup(tree: FilterGroupNode, targetId: string, fn: (g: FilterGroupNode) => FilterGroupNode): FilterGroupNode {
  if (tree.id === targetId) return fn(tree);
  return {
    ...tree,
    children: tree.children.map((c) => (c.kind === 'group' ? mapGroup(c, targetId, fn) : c)),
  };
}

export function addConditionToGroup(
  tree: FilterGroupNode,
  groupId: string,
  fields: readonly FilterFieldDef[],
): FilterGroupNode {
  return mapGroup(tree, groupId, (g) => ({
    ...g,
    children: [...g.children, createCondition(fields)],
  }));
}

export function addSubGroup(
  tree: FilterGroupNode,
  groupId: string,
  fields: readonly FilterFieldDef[],
  maxDepth = 3,
): FilterGroupNode {
  const insert = (node: FilterGroupNode, depth: number): FilterGroupNode => {
    if (node.id === groupId) {
      if (depth >= maxDepth) return node;
      const sub: FilterGroupNode = {
        id: nextRuleId('grp'),
        kind: 'group',
        match: node.match === 'all' ? 'any' : 'all',
        negate: false,
        children: [createCondition(fields)],
      };
      return { ...node, children: [...node.children, sub] };
    }
    return {
      ...node,
      children: node.children.map((c) => (c.kind === 'group' ? insert(c, depth + 1) : c)),
    };
  };
  return insert(tree, 1);
}

export function updateGroup(
  tree: FilterGroupNode,
  groupId: string,
  patch: Partial<Pick<FilterGroupNode, 'match' | 'negate'>>,
): FilterGroupNode {
  return mapGroup(tree, groupId, (g) => ({ ...g, ...patch }));
}

export function updateCondition(
  tree: FilterGroupNode,
  conditionId: string,
  patch: Partial<Pick<FilterConditionNode, 'field' | 'operator' | 'value'>>,
  fields: readonly FilterFieldDef[],
): FilterGroupNode {
  const walk = (node: FilterGroupNode): FilterGroupNode => ({
    ...node,
    children: node.children.map((c) => {
      if (c.kind === 'group') return walk(c);
      if (c.id !== conditionId) return c;
      const merged: FilterConditionNode = { ...c, ...patch };
      if (patch.field && patch.field !== c.field) {
        const def = fields.find((f) => f.id === patch.field);
        if (def) {
          const ops = FILTER_OPERATORS_BY_TYPE[def.type];
          if (patch.operator === undefined) merged.operator = ops[0]?.value ?? 'equals';
          if (patch.value === undefined) merged.value = def.options?.[0]?.value ?? '';
        }
      }
      return merged;
    }),
  });
  return walk(tree);
}

export function removeFilterNode(tree: FilterGroupNode, nodeId: string): FilterGroupNode {
  if (tree.id === nodeId) return tree;
  const walk = (node: FilterGroupNode): FilterGroupNode => ({
    ...node,
    children: node.children
      .filter((c) => c.id !== nodeId)
      .map((c) => (c.kind === 'group' ? walk(c) : c)),
  });
  return walk(tree);
}

export function countFilterConditions(tree: FilterGroupNode): number {
  let count = 0;
  for (const child of tree.children) {
    if (child.kind === 'condition') count += 1;
    else count += countFilterConditions(child);
  }
  return count;
}

export function describeFilterTree(tree: FilterGroupNode, fields: readonly FilterFieldDef[]): string {
  const parts = tree.children
    .map((child) => {
      if (child.kind === 'group') {
        const inner = describeFilterTree(child, fields);
        return inner ? `(${inner})` : '';
      }
      const def = fields.find((f) => f.id === child.field);
      const fieldLabel = def?.label ?? child.field;
      if (child.operator === 'is_empty') return `${fieldLabel} is empty`;
      const valLabel = def?.options?.find((o) => o.value === child.value)?.label ?? child.value;
      return `${fieldLabel} ${child.operator} "${valLabel}"`;
    })
    .filter(Boolean);

  if (parts.length === 0) return '';
  const glue = tree.match === 'all' ? ' AND ' : ' OR ';
  const expr = parts.join(glue);
  return tree.negate ? `NOT (${expr})` : expr;
}
