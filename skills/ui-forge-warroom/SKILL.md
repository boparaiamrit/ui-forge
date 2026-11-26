---
name: ui-forge-warroom
description: Protocol-First War-Room skill for defining multi-YAML architecture (protocol, domain contracts, pages, and optional legacy migration manifests), mechanically validating structure before coding, and building zero-third-party frontend (React 19 + Vue 3.5) and 3-layer backend (REST, gRPC-Web, Navree API, Navree Native) strictly from validated specs with full E2E and visual proof.
---

# UI Forge v5 — War-Room Delivery Skill

Use this skill whenever you are:
- Standing up a new application or module on **UI Forge v5** (React 19 + Vue 3.5 zero-third-party building blocks + `UiNode` v5 + Navree Layout Grammar).
- Adding or modifying a multi-protocol feature across **REST**, **gRPC-Web**, **Navree API**, **Navree Native**, or **SSE**.
- Migrating an existing legacy module (e.g., Next.js `apps/web` or Nuxt) onto UI Forge v5 without losing parity or introducing third-party UI libraries.
- Changing any wire protocol, header, auth rule, DTO, RPC signature, or `UiNode` vocabulary.

---

## Core War-Room Laws (Non-Negotiable)

1. **War-Room 3-Phase Order:** **Define Structure → Validate Structure → Build Backend & Frontend.** Never write backend handlers or frontend screens before Phase 2 passes with `0 violations`.
2. **Protocol Always Changes First:** Whenever a protocol, header, auth flow, error envelope, gRPC signature, Navree `operationId`, or `UiNode` vocabulary changes, update `specs/protocol.yaml` and/or `specs/contracts/<domain>.contract.yaml` **FIRST** and run `pnpm run check:protocol` before touching any code.
3. **Zero Third-Party UI Dependencies:** Every L1–L5 block is built in-house (34 third-party UI packages mechanically banned by `@ui-forge/dependency-gate`).
4. **Backend Business & Logical Integrity:** Every backend operation must follow `prompts/02-BACKEND-LOGIC-PROMPT.md` (3-layer separation, tenant scoping, authoritative server RBAC, explicit `INV-*` business invariants, idempotency, audit logging, and safe server-authored `UiNode` trees) and be double-checked against `specs/contracts/<domain>.contract.yaml`.
5. **Visual & Behavioral Proof Required:** Never mark work done without passing `pnpm run validate:poc` (`0` unexpected errors) and visually inspecting every changed Desktop (`1440×900`), Mobile (`390×844`), and RTL/Dark screenshot.

---

## Multi-YAML Architecture (Complete 10-Tier Full-Stack Engineering OS)

Combining **Superdev** (plan/contracts first, one module at a time, evidence-backed QA, strict `DONE = exit 0`), **UI Forge** (MSSP tenant isolation, BullMQ queue-isolation Agent #4, 8-agent security audit, shared cross-module facades), **Navree** (closed `UiNode` JSON & layout grammar), and **`ui-sdk.dev`** (composable L0 behaviors), UI Forge v5 enforces a **10-Tier Full-Stack Multi-YAML hierarchy** mechanically cross-checked by `pnpm run check:protocol`:

```
specs/
├── system.yaml                            # [TIER 1] Product identity, environments, bundle/mobile/WCAG SLOs, security & release policy
├── architecture.yaml                      # [TIER 2] Frontend L0-L6 DAG, Backend 6-role SRP, BE-vs-FE boundary matrix, topology & bans
├── protocol.yaml                          # [TIER 3] Wire headers, 401->429 auth, REST/gRPC/Navree/SSE & vocab (UPDATE FIRST!)
├── components.yaml                        # [TIER 4] Design tokens, visual quality rules, min-heights, a11y & 116-block shadcn/UiNode catalog
├── scaling.yaml                           # [TIER 5] Input ceilings (64KB/depth 16/XSS), scaling tiers (1k->10M), worker selection matrix
├── integrations.yaml                      # [TIER 6] Module hierarchy tiers (0->3), public facades, domain events & DFS cycle check
├── modules/<module>.module.yaml           # [TIER 7] Full-stack vertical modules (DB tables, 3-layer BE, queues/workers, FE route, E2E)
├── contracts/<domain>.contract.yaml       # [TIER 8] Shared Backend <-> Frontend entities, RBAC, INV-* invariants & operations
├── stories/<domain>.stories.yaml          # [TIER 9] Executable User Stories + mustPass + adversarial mustReject (100% op coverage!)
├── app.yaml + pages/<page-id>.yaml        # [TIER 10] App shell & declarative pages (layoutTree + 100%-JSON UiNode v5)
└── migrations/<module>.migration.yaml     # [OPTIONAL] Add ONLY when migrating a legacy system/module
```

### Base Files Required for EVERY Greenfield Setup
Ensure these base files exist and validate cleanly (`pnpm run check:protocol`) before writing feature code:
- `specs/system.yaml`, `specs/architecture.yaml`, `specs/protocol.yaml`, `specs/components.yaml`, `specs/scaling.yaml`, `specs/integrations.yaml`
- `specs/modules/<module>.module.yaml`, `specs/contracts/<domain>.contract.yaml`, `specs/stories/<domain>.stories.yaml`
- `specs/app.yaml` + `specs/pages/<page-id>.yaml`
- `prompts/00-SYSTEM-PROMPT.md`, `prompts/01-FUNCTION-PROMPTS.md`, `prompts/02-BACKEND-LOGIC-PROMPT.md`, `prompts/03-ENGINEERING-FUNCTIONS-AND-STORIES-PLAYBOOK.md`
- `docs/BASE-SETUP-AND-COMPONENT-GUIDE.md`

### Superdev × UI Forge Non-Negotiable Execution Rules
- **One Module at a Time with Live Proof:** Never mark a module complete without passing `check:protocol` (10 tiers), `check:matrix` (116×2 blocks), backend adversarial security probes (`<script>`, `__proto__`, 70KB payload, depth-20 JSON, `pageSize>100`, RBAC `403`, cross-tenant isolation), and live React + Vue Chrome E2E (`0` unexpected errors).
- **Never Self-Accept Gaps (Superdev BLD-6):** If a check cannot run, stop and ask the operator for an explicit `ACCEPTANCES.md` entry — an agent NEVER fabricates or self-signs an acceptance.

### Additional Files Required ONLY When Migrating a Legacy System
When migrating a legacy route/module (e.g., Next.js `apps/web/app/<module>`):
1. Create `specs/migrations/<module>.migration.yaml` (copy `specs/migrations/legacy-module.migration.example.yaml`) declaring:
   - `legacySource.framework`, `legacySource.routes`, and `legacySource.legacyDependenciesRemoved`
   - `targetSpec` pointers (`protocolFile`, `contractFile`, `pageFile`, `targetRoute`)
   - Explicit `parityGates` (payloads, tenant isolation, RBAC, multi-viewport visual proof)
   - `cutoverStrategy` (`strangler-fig-route-flag`, `parallel-shadow`, etc.) and `rollbackPlan`
2. Verify `specs/migrations/<module>.migration.yaml` parses cleanly via `pnpm run check:protocol` (`MigrationManifestSchema`).
3. Keep the migration manifest until cutover + soak complete, then archive or remove it cleanly.

---

## War-Room Execution Procedure

### Phase 1 — Define the Structure (Spec & Protocol First)

1. **Review / Update Master Protocol (`specs/protocol.yaml`):**
   - Confirm `protocolVersion`, `uiVocabVersion`, required headers (`Authorization`, `x-workspace-id`, `x-role-profile`, `x-idempotency-key`, `x-trace-id`, `x-grpc-*`, `x-navree-*`), auth single-flight rules, transport definitions (`rest`, `grpc-web`, `navree-api`, `navree-native`, `sse`), and `securityInvariants` (`tenantScopingRequired: true`, `zeroThirdPartyUiDeps: true`).
   - If adding a new transport rule or vocabulary node, bump `protocolVersion` / `uiVocabVersion` here FIRST.
2. **Author Domain Contract (`specs/contracts/<domain>.contract.yaml`):**
   - Declare `domain`, `version`, `owner`, `tenantScoped: true`.
   - Declare every `permission` (RBAC scope).
   - Declare every `entity` and field (mark user-supplied text fields with `userText: true` so the UI wraps them in `<UserText>` `<bdi>`).
   - Declare every `businessInvariants` entry (`INV-<DOM>-01`, `02`, ...) with exact `rule` and `onViolation` HTTP/gRPC error behavior.
   - Declare every `operation` with exact `protocol`, `endpoint`, `httpMethod`, `service`+`rpcMethod` (if `grpc-web`), `operationId` (if `navree-api`), `permission`, `idempotent`, `auditEvent`, `input`, `output`, and `errors`.
3. **Author Declarative Page Spec (`specs/pages/<page-id>.yaml`) & Register in `specs/app.yaml`:**
   - Prefer `type: ui-node` (`UiNode` v5 JSON tree: `ribbon`, `adaptive`, `grid`, `card`, `region`, `activity-feed`, `figure`, `gauge`, `qr`, `markdown`, `unknown { alt }`) or `layout: composed` (`layoutTree`) over inventing custom L4 widgets.
   - Bind every `region` / `dataSource` strictly to the `endpoint`, `protocol`, `service`/`rpcMethod`, or `operationId` declared in `specs/contracts/<domain>.contract.yaml`.
4. **If Migrating a Legacy System:** Add `specs/migrations/<module>.migration.yaml` following the schema above.

---

### Phase 2 — Validate the Structure (Hard Mechanical Gate)

Run ALL structure validators BEFORE writing or modifying backend/frontend implementation code:

```bash
pnpm run check:protocol   # Validates protocol.yaml, contracts/*.yaml, migrations/*.yaml, and cross-checks EVERY page against contracts
pnpm run compile          # Validates app.yaml + pages/*.yaml (Zod + UiNode depth/count/XSS/action safety) and emits lazy routes
pnpm run check:rules      # Negative semantic rules (verifies invalid specs, banned patterns, and broken contracts are rejected)
pnpm run check:matrix     # Enforces L0-L5 DAG, 34 banned 3rd-party UI deps, line caps, and React<->Vue mirrored parity
pnpm run test:core        # Deterministic L0 tests (UiNode downgrade, gRPC validation, floating clamps, cartography, theme contrast)
```

**HARD STOP:** Do NOT move to Phase 3 until all five commands exit `0`.

---

### Phase 3 — Build Backend & Frontend From the Validated Structure

#### Step 3A — Backend Business, Logical & Transport Layers
1. Load `prompts/02-BACKEND-LOGIC-PROMPT.md` alongside `specs/protocol.yaml` and `specs/contracts/<domain>.contract.yaml`.
2. Implement the 3 backend layers strictly from the contract:
   - **Transport Adapter:** Wire routes (`/v1/*`, `/grpc/<service>/<method>`, `/api/v1/navree/*`, `/_navree/native/*`, SSE), CORS allowlist for all protocol headers, and exact error/gRPC-status envelope mapping.
   - **Business & Logical Service Layer:** Enforce tenant scoping (`companyId + workspaceId + domainId`), server-side RBAC for every `operation.permission`, every `INV-*` business invariant, idempotency, transactional audit trail (`auditEvent`), and `UiNodeSchema` validation on `navree-native` outputs.
   - **Repository Layer:** Parameterized tenant-scoped queries returning exact entity fields.
3. **Double-Check Against the Backend Prompt Checklist:** Walk through all 10 items in `prompts/02-BACKEND-LOGIC-PROMPT.md` Section 2 (Protocol Conformance, DTO Parity, `fieldErrors`, 401→429 refresh, Tenant Isolation, RBAC direct-call refusal, `INV-*` tests, Navree Native safety, CORS headers, E2E telemetry).

#### Step 3B — Frontend Blocks, Component Discovery & Dynamic Navree Composition
1. **Check Available Catalog First (`specs/components.yaml` + `packages/contracts/src/component-matrix.ts`):** All **116 mirrored zero-dep blocks** (100% shadcn/ui parity including `Popover`, `HoverCard`, `Alert`, `ToastHost`, `CommandPalette`, `DropZone`, `InfiniteScroll`, `ToggleGroup`, `RibbonBar`, `ActivityFeed`, plus L0 CSS motion tokens `.hf-animate-*` / `.hf-scroll-area` / `.hf-drop-active`) are already available across React 19 and Vue 3.5.
2. **Lazy Loading & Scalability by Default:** Mark secondary tabs and heavy widgets (`loading: lazy` / `onVisible`), use `InfiniteScroll` (`t: infinite-feed`) with `O(1)` keyset cursors for growing streams, and `DropZone` (`t: drop-zone`) for drag-and-drop CSV/file uploads.
3. **Navree-Style Dynamic Composition:** Compose custom screens purely in YAML/JSON via `type: ui-node` (33 closed kinds + `Unknown -> alt` fallback) — **zero hand-written page `.tsx`/`.vue` code is needed** (`pnpm run compile` wires both React 19 and Vue 3.5 lazy routes automatically!).
4. If a genuinely new dynamic or atomic block is required:
   - Follow `prompts/01-FUNCTION-PROMPTS.md` (Function A for L0 engine, Function B for mirrored React 19 + Vue 3.5 L1–L3 block, Function C for L4 widget).
   - Register the block in `packages/contracts/src/component-matrix.ts`, add its visual/reuse contract to `specs/components.yaml`, export from both `react-blocks/src/index.ts` and `vue-blocks/src/index.ts`, and update `docs/BASE-SETUP-AND-COMPONENT-GUIDE.md`.
   - Re-run `pnpm run check:protocol && pnpm run check:matrix`.

#### Step 3C — Full Verification & Multi-Viewport Visual Proof
1. Run the complete dual-target verification suite:
   ```bash
   pnpm run validate:poc
   pnpm exec tsx scripts/capture-visual-proof.ts
   ```
2. Verify EVERY static gate passes (Core transcripts, Protocol Conformance, Spec Compile, Semantic Rules, Dependency Matrix, React `tsc`, Vue `vue-tsc`, React Vite build, Vue Vite build) and EVERY live Chrome E2E check passes on BOTH React 19 and Vue 3.5 with `0` unexpected console/page errors.
3. **Visually Inspect Every Changed Screenshot (`read_file`):**
   - Desktop (`1440×900`) — React vs Vue parity, layout balance, contrast, spacing, no clipped labels.
   - Mobile (`390×844`) — `0px` horizontal overflow, readable ribbon/tabs/tables (`min-h >= 260px`), portaled popovers in bounds, usable WYSIWYG editor (`min-h >= 180px`).
   - Dark mode & Arabic RTL (`dir="rtl"`) — semantic tokens, logical margins/padding, `<bdi>` user text isolation.
4. Fix any visual or behavioral defect at the L0–L5 block/token level (never one-off hacks) and re-verify.

---

## Final War-Room Double-Check Sign-Off

Before concluding any session under this skill, confirm every box:
- [ ] `specs/protocol.yaml` reflects the latest wire headers, auth rules, transports, and `uiVocabVersion`.
- [ ] `specs/contracts/<domain>.contract.yaml` documents every entity, RBAC permission, `INV-*` business invariant, and operation.
- [ ] `specs/migrations/<module>.migration.yaml` exists and validates (ONLY if migrating a legacy system).
- [ ] `pnpm run check:protocol` passes with `0 violations`.
- [ ] Backend business/logical/transport code passed all 10 double-checks from `prompts/02-BACKEND-LOGIC-PROMPT.md`.
- [ ] `pnpm run validate:poc` passes 100% across all static gates and all React + Vue live Chrome E2E checks (`0` unexpected errors).
- [ ] All newly captured desktop & `390×844` mobile screenshots were visually inspected via `read_file`.
- [ ] `docs/BASE-SETUP-AND-COMPONENT-GUIDE.md` and `ARCHITECTURE.md` reflect any added/modified blocks or protocols.
