# UI Forge v5 — Engineering Function Prompt Pack

> Dedicated, copy-paste-ready task prompts for every engineering function in the UI Forge + Navree + gRPC lifecycle. Always pair these with [00-SYSTEM-PROMPT.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/prompts/00-SYSTEM-PROMPT.md), [02-BACKEND-LOGIC-PROMPT.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/prompts/02-BACKEND-LOGIC-PROMPT.md), and [skills/ui-forge-warroom/SKILL.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/skills/ui-forge-warroom/SKILL.md).

---

## Function A — Build a New L0 Pure Engine (Math, Cartography, Protocol, AST)

```markdown
Task: Build a zero-dependency L0 engine `<engine-name>.ts` in `packages/contracts/src/`.

Requirements:
1. Pure TypeScript only — ZERO React, Vue, DOM, or third-party UI imports. Max 500 lines.
2. Export deterministic input/output TypeScript interfaces and pure functions from `packages/contracts/src/index.ts`.
3. If the engine embeds open-source vector/atlas data (e.g. Natural Earth CC0, ISO country codes), commit a reproducible generator script in `scripts/` and ensure `packages/contracts/package.json` keeps `"sideEffects": ["*.css"]` so Vite tree-shakes data strictly into the lazy widget chunk.
4. Handle strict `noUncheckedIndexedAccess` cleanly (no `!` assertions on unverified dynamic indices).
5. Add deterministic unit tests in `packages/contracts/tests/transcript.test.ts` covering happy path, boundary clamps, XSS/injection refusal, and edge cases.
6. Run `pnpm run test:core && pnpm run check:matrix`.
```

---

## Function B — Build a New Mirrored L1 / L2 / L3 Building Block (React 19 + Vue 3.5)

```markdown
Task: Build mirrored zero-dependency `<Layer>` block `<BlockName>` for BOTH React 19 (`packages/react-blocks/src/<layer>/<BlockName>.tsx`) and Vue 3.5 (`packages/vue-blocks/src/<layer>/<BlockName>.vue`).

Checklist:
1. Respect layer import rules and max line limits (`L1<=160`, `L2<=260`, `L3<=320`). ZERO sibling imports inside the same layer. ZERO third-party UI libraries.
2. Add `data-slot="<kebab-name>"` on the root element and use only semantic CSS tokens (`bg-surface`, `text-foreground`, `border-border`, `text-primary`, etc.) + logical RTL utilities (`ps-`, `pe-`, `start-`, `end-`).
3. War-Room Reuse & Responsive Rules:
   - Define an explicit minimum usable height/width when reused inside cards, modals, drawers, or `390px` phones.
   - If the block renders a floating menu/popover/dialog, Portal (`createPortal`) / `<Teleport to="body">` and compute coordinates via L0 `computeFloatingPosition()` + restore focus on `Escape`.
   - Zero nested interactive roles (never wrap a `<button>` inside `role="button"`).
   - Provide keyboard navigation + ARIA attributes matching WAI-ARIA APG.
4. Register `<BlockName>` in `packages/contracts/src/component-matrix.ts`, export from both `react-blocks/src/index.ts` and `vue-blocks/src/index.ts`, and add a `How to Use` section in `docs/BASE-SETUP-AND-COMPONENT-GUIDE.md`.
5. Run `pnpm run check:matrix && pnpm run typecheck:react && pnpm run typecheck:vue`.
```

---

## Function C — Build a Multi-Protocol L4 Widget or `UiNode` `Region` (REST / gRPC-Web / Navree API / Navree Native / SSE)

```markdown
Task: Wire `<FeatureName>` as a fault-isolated L4 widget (or `UiNode` `region`) backed by `<rest | grpc-web | navree-api | navree-native | sse>`.

Checklist:
1. Declare the data contract in `packages/contracts/src/dsl-schema.ts` or `ui-node-schema.ts`:
   - If `grpc-web`: MUST include `service` (`pkg.v1.ServiceName`), `rpcMethod`, and `endpoint`.
   - If `navree-api`: MUST include `operationId` matching `/api/openapi.json`.
   - If `navree-native`: set `mode: 'server-tree'` and validate returned tree via `UiNodeSchema.safeParse()`.
2. All I/O MUST pass through L0 `executeQuery` / `executeMutation` / `streamAiChat` inside TanStack Query (`useQuery` / `useQueries` / `useMutation`), keyed with `buildQueryKey(queryKey, workspaceId, params)` so workspace switching clears caches cleanly.
3. Render matching `<Skeleton variant="..." />` while pending, `<ErrorCard onRetry={...} />` on failure, and wrap inside `WidgetBoundary` (`errorPolicy: 'isolate'`).
4. Add matching endpoint + telemetry counter in `packages/poc-api-server/src/server.ts` and add a live Chrome E2E assertion in `scripts/validate-poc.ts` verifying both React 19 and Vue 3.5.
```

---

## Function D — Compose a Full Page or Ribbon/Activity App Purely in YAML/JSON (`UiNode` v5)

```markdown
Task: Compose route `/<route>` in `specs/pages/<page-id>.yaml` using pure declarative YAML/JSON (ZERO hand-written `.tsx` or `.vue` app code).

Checklist:
1. Choose layout strategy:
   - Standard CRUD / Dashboard: `layout: composed` with recursive `layoutTree` (`stack`, `row`, `grid` cols/fit/ratio, `section`, `split`, `tabs`, `widget`).
   - Custom Ribbon, Activity App, or bespoke composite UI: `type: ui-node` with closed `UiNode` primitives (`ribbon`, `adaptive`, `grid`, `card`, `region`, `activity-feed`, `figure`, `gauge`, `qr`, `markdown`, `badge`, `avatar`, `flag`, `button`, `unknown { alt }`).
2. Bind reactive filter state (`initialState`) via Ribbon `toggle-group` (`stateKey`) into `region.params` (`$state.<key>`) so changing ribbon controls automatically re-queries REST / gRPC-Web / Navree API endpoints.
3. Use ONLY closed `UiAction` actions (`navigate`, `set-state`, `toggle-state`, `mutate`, `toast`, `copy`) — never inline JS.
4. Register route in `specs/app.yaml`, compile with `pnpm run compile`, verify `pnpm run check:rules` passes with 0 diagnostics, and capture desktop (`1440×900`) + mobile (`390×844`) screenshots.
```

---

## Function E — War-Room Visual & Multi-Viewport QA Audit Prompt

```markdown
Task: Run a War-Room QA audit on `<module/page>` across Desktop (`1440×900`), Short Laptop (`1024×600`), and Mobile (`390×844`), in Light, Dark, and Arabic RTL (`dir="rtl"`).

Verify EVERY item with live Chrome measurements and screenshots:
1. Horizontal overflow: `document.documentElement.scrollWidth <= window.innerWidth + 4` on every viewport.
2. Reuse min-height: Tables (`>=260px`), Editors (`>=180px`), Charts (`>=200px`), Canvases (`>=320px`) never collapse when empty or inside cards/modals.
3. Popover/Menu escape: Open row `DropdownMenu`, `DateRangePicker`, `Combobox`, and `TableToolbar` popovers on the LAST row and on `390×844` — verify `rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight`.
4. Visual inspection: Open every captured PNG with `read_file` and check for clipped labels, overlapped text, truncated titles, broken SVG aspect ratios, translucent sticky-header bleed, or React↔Vue visual drift.
5. Fix every defect at the component/token layer (never with one-off page hacks) and re-verify.
```

---

## Function F — Migrate a Legacy `apps/web` (Next.js) Route to UI Forge v5

```markdown
Task: Migrate legacy route `apps/web/app/<route>/page.tsx` into UI Forge v5 using the War-Room 3-Phase Strategy (`skills/ui-forge-warroom/SKILL.md`).

Steps:
1. Phase 1 (Define Structure):
   - Audit legacy API calls, DTOs, filters, forms, drawers, RBAC permissions, and specialized components.
   - Update `specs/protocol.yaml` (if any new header/transport rule is needed) and create `specs/contracts/<domain>.contract.yaml` (entities, permissions, `INV-*` business invariants, operations).
   - Create `specs/migrations/<module>.migration.yaml` (recording legacy routes, removed 3rd-party UI deps, parity gates, strangler cutover & rollback plan).
   - Author `specs/pages/<module>.yaml` using existing L1–L5 blocks and `UiNode` v5.
2. Phase 2 (Validate Structure — before writing code):
   - Run `pnpm run check:protocol && pnpm run compile && pnpm run check:rules && pnpm run check:matrix`.
3. Phase 3 (Build Backend & Frontend):
   - Implement/verify backend business & logical layers strictly via `prompts/02-BACKEND-LOGIC-PROMPT.md` (double-check all 10 conformance items).
   - If a genuinely missing atomic UI capability exists, follow Function A + Function B first — never import a legacy third-party UI package.
   - Run `pnpm run validate:poc` and capture side-by-side desktop + mobile + RTL screenshots proving parity or superiority over the legacy Next.js screen.
```
