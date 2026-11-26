/**
 * L0 — Zero-Dependency Hierarchical Org-Chart Tree Layout Engine
 *
 * Replaces `d3-hierarchy` (3 files in UI Forge apps/web) with a clean bottom-up subtree-width
 * layout producing exact (x, y) coordinates and cubic-bezier parent->child connectors.
 */

export interface OrgNodeInput {
  id: string;
  name: string;
  role: string;
  department: string;
  riskScore: number;
  children?: OrgNodeInput[];
}

export interface PositionedOrgNode {
  id: string;
  name: string;
  role: string;
  department: string;
  riskScore: number;
  x: number;
  y: number;
  childCount: number;
  collapsed: boolean;
}

export interface OrgEdgePath {
  id: string;
  path: string;
}

export const ORG_NODE_W = 228;
export const ORG_NODE_H = 78;
const H_GAP = 24;
const V_GAP = 46;

export function computeOrgTreeLayout(
  root: OrgNodeInput,
  collapsedIds: readonly string[] = [],
): { nodes: PositionedOrgNode[]; edges: OrgEdgePath[]; width: number; height: number } {
  const collapsedSet = new Set(collapsedIds);
  const widths = new Map<string, number>();

  function measure(node: OrgNodeInput): number {
    const kids = !collapsedSet.has(node.id) && node.children ? node.children : [];
    if (kids.length === 0) {
      widths.set(node.id, ORG_NODE_W);
      return ORG_NODE_W;
    }
    const sum = kids.reduce((acc, k) => acc + measure(k), 0) + (kids.length - 1) * H_GAP;
    const w = Math.max(ORG_NODE_W, sum);
    widths.set(node.id, w);
    return w;
  }

  const totalW = measure(root);
  const nodes: PositionedOrgNode[] = [];
  const edges: OrgEdgePath[] = [];
  let maxY = ORG_NODE_H;

  function place(node: OrgNodeInput, leftX: number, depth: number): PositionedOrgNode {
    const subW = widths.get(node.id) ?? ORG_NODE_W;
    const x = Math.round(leftX + (subW - ORG_NODE_W) / 2);
    const y = 24 + depth * (ORG_NODE_H + V_GAP);
    if (y + ORG_NODE_H > maxY) maxY = y + ORG_NODE_H;

    const allKids = node.children ? node.children : [];
    const isCollapsed = collapsedSet.has(node.id);
    const positioned: PositionedOrgNode = {
      id: node.id,
      name: node.name,
      role: node.role,
      department: node.department,
      riskScore: node.riskScore,
      x,
      y,
      childCount: allKids.length,
      collapsed: isCollapsed,
    };
    nodes.push(positioned);

    if (!isCollapsed && allKids.length > 0) {
      let cursor = leftX;
      for (const kid of allKids) {
        const kidSubW = widths.get(kid.id) ?? ORG_NODE_W;
        const placedKid = place(kid, cursor, depth + 1);
        const sx = x + ORG_NODE_W / 2;
        const sy = y + ORG_NODE_H;
        const tx = placedKid.x + ORG_NODE_W / 2;
        const ty = placedKid.y;
        const midY = Math.round((sy + ty) / 2);
        edges.push({
          id: `${node.id}->${kid.id}`,
          path: `M ${sx} ${sy} C ${sx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`,
        });
        cursor += kidSubW + H_GAP;
      }
    }
    return positioned;
  }

  place(root, 24, 0);
  return { nodes, edges, width: totalW + 48, height: maxY + 32 };
}
