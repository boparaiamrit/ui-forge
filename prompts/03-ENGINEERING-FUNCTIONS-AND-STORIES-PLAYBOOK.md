# UI Forge v5 × Superdev × UI Forge — Executable Engineering Functions & User-Story Playbook

> Copy-paste-ready role instructions answering EVERY architectural question most frameworks leave vague: **scaling, worker selection, Backend vs Frontend split, SRP backend decomposition, cross-module hierarchy, new UI construction, user stories (PASS + MUST-REJECT), and adversarial security testing.**
> Pair with [00-SYSTEM-PROMPT.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/prompts/00-SYSTEM-PROMPT.md), [02-BACKEND-LOGIC-PROMPT.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/prompts/02-BACKEND-LOGIC-PROMPT.md), and all **10 validated YAML tiers** under `specs/`.

---

## Decision Matrix 1 — Backend vs. Frontend Responsibility Law (`specs/architecture.yaml`)

| Concern | Owner | Non-Negotiable Rule |
|---|---|---|
| Auth, JWT, Session, RBAC/CASL | **Backend (Authoritative)** | Client UI gating (`DisabledWithReason`) is UX only; server rejects unauthorized direct HTTP/gRPC calls with `403 / grpc-status: 7`. |
| Tenant Scoping (`companyId`, `workspaceId`, `domainId`) | **Backend (Authoritative)** | Resolved from verified session/header (`CurrentWorkspace`), NEVER trusted from request body (Superdev `BE-2`). |
| Business Invariants (`INV-*`), Cycles, Uniqueness, Money, ML Risk | **Backend Service Layer** | Enforced inside database transactions; never rely on client-side form checks alone. |
| Derived Fields (`managerEmail`, `actorId`, UTC timestamps, counts) | **Backend Service Layer** | Computed server-side (UI Forge `manager-email-server-derived`); client sends IDs/inputs only. |
| Filter, Sort, Search, Pagination (`> 100` rows) | **Backend Repository Layer** | Indexed DB queries (`BE-16`), `pageSize <= 100` (`BE-7`), `O(1)` keyset cursors for long/growing streams. |
| Adversarial Input Ceilings & Script Blocking | **Backend Boundary (`L0 input-security.ts`)** | `<= 64 KB` JSON cap (`413`), depth `<= 16`, `__proto__`/`constructor` refusal, `<script>`/`javascript:` rejection. |
| Layout, Mobile `390px` Adaptation, RTL `<bdi>`, Focus/Keyboard | **Frontend (`L0–L5`)** | Navree Layout Grammar + `UiNode` v5 + `ui-sdk`-style behavior primitives + semantic CSS tokens. |
| Optimistic Feedback, Drafts, Inline `fieldErrors`, Lazy Chunks | **Frontend (`L4` Widgets)** | `loading: lazy` on secondary tabs/heavy widgets; strict rollback on server `409` conflict. |

---

## Decision Matrix 2 — How to Choose the Right Execution Model / Worker (`specs/scaling.yaml`)

| Workload Profile | Choose | Mandatory Guardrails |
|---|---|---|
| CRUD, validation, indexed lookup `< 250 ms` | **`sync-http`** | JwtGuard + TenantContext + `pageSize <= 100` + input ceilings. |
| CSV/XLSX import, directory sync, bulk `> 500` IDs, email/SMS/vishing delivery, ML batch scoring | **`async-queue`** (BullMQ / Navree Queue) | **UI Forge Agent #4 Law:** Worker bypasses HTTP guards — job payload MUST carry tenant IDs and EVERY DB query MUST scope by them. Idempotent (`BE-10`), 3 retries exponential backoff → DLQ. |
| Daily/hourly SLA digests, delta syncs, nightly ML rescoring, cert renewals | **`scheduled-cron`** | **Superdev BE-11 Law:** Safe to run twice; workspace-local `timeZone` (`BE-15`); opens 1 tenant transaction per workspace; catches up missed days. |
| Video rendering, headless PDF, attachment malware sandboxing, heavy ML | **`isolated-worker`** | Subprocess / container with hard memory (`--max-old-space-size` / cgroup) and timeout kill; zero shared mutable state. |
| AI chat tokens + tool cards, live sync progress, live SOC tailing | **`sse-stream`** | Auth + tenant check on handshake; clean disconnect teardown (`req.on('close')`); per-user concurrent stream cap. |

---

## Decision Matrix 3 — 4-Rung UI Escalation Ladder (When & How to Build New UI)

1. **Rung 1 (Reuse First):** Use existing L4/L5 blocks from `specs/components.yaml` (**116 mirrored blocks** covering 100% of UI Forge + shadcn/ui) via `specs/pages/<page>.yaml`.
2. **Rung 2 (Dynamic JSON Composition — Navree Pattern):** Need a custom Ribbon, Activity Feed, Popover/HoverCard, DropZone, Keyset Infinite Feed, Adaptive mobile/desktop card, or server-authored brief? Compose **100% in JSON/YAML via `type: ui-node` (33 closed kinds + `Unknown -> alt`)** — zero `.tsx`/`.vue` page code!
3. **Rung 3 (New Composable Atom/Molecule/Behavior — `ui-sdk.dev` Pattern):** Only if a genuinely new interactive behavior does not exist, create a pure L0 engine/behavior (`packages/contracts/src/`) + mirrored L1–L3 React 19 & Vue 3.5 block obeying layer line caps, portaled `floating.ts` positioning, L0 motion tokens, and RTL `<UserText>`.
4. **Rung 4 (New Domain L4 Widget):** Wrap inside `WidgetBoundary` (`loading: lazy`, matching `Skeleton`, `ErrorCard` retry), register in `component-matrix.ts` + `specs/components.yaml`, and prove across Desktop (`1440×1120`), Laptop (`1024×600`), Mobile (`390×844`), Dark, and Arabic RTL!

---

## The 6 Executable Engineering Function Prompts

### Role 1 — Story, Acceptance & Adversarial Rejection Author (`specs/stories/<module>.stories.yaml`)
```markdown
Task: Author `specs/stories/<module>.stories.yaml` BEFORE writing a single line of code.
Requirements:
1. Read `specs/contracts/<module>.contract.yaml` and list EVERY operation.
2. For each user story (`US-<MOD>-NN`), write explicit `given / when / then` `mustPass` scenarios covering happy path, workspace switching, timezone/RTL, and empty states.
3. For EVERY operation in the contract, write AT LEAST ONE `mustReject` adversarial/negative case covering:
   - XSS/script injection (`<script>alert(1)</script>`, `javascript:alert(1)`) -> 400 `UNSAFE_INPUT`
   - Prototype pollution (`__proto__`, `constructor`) -> 400 `PROTOTYPE_POLLUTION_BLOCKED`
   - Oversized payload (`> 64 KB` JSON / `> 10 MB` upload) -> 413 `PAYLOAD_TOO_LARGE`
   - Deep JSON nesting (`depth > 16`) -> 400 `JSON_TOO_DEEP`
   - Direct RBAC bypass (`analyst` calling write/delete/import) -> 403 `PERMISSION_DENIED`
   - Cross-tenant IDOR (`workspaceId` spoofing) -> 403/404 with zero existence leak (`BE-3`)
   - Domain invariant violation (invalid enum, bad keyset cursor, `pageSize > 100`, duplicate email, manager cycle) -> 400 / 409 / gRPC `3`/`9`.
4. Run `pnpm run check:protocol` — confirm `0 violations` (100% PASS + MUST-REJECT coverage).
```

### Role 2 — Scaling, Worker & Cross-Module Integration Architect (`specs/scaling.yaml` + `specs/integrations.yaml`)
```markdown
Task: Place module `<module>` cleanly in the platform hierarchy and declare its scaling & worker topology.
Requirements:
1. Assign `<module>` its exact tier in `specs/integrations.yaml` (Tier 0 Kernel -> Tier 1 Core Identity -> Tier 2 Domain Execution -> Tier 3 Intelligence/Observability).
2. Enforce hierarchy law: `<module>` may depend ONLY on same-or-lower-tier modules via declared `publicFacades`. To notify a higher-tier module, emit an async domain event — NEVER create a reverse or circular dependency, and NEVER read another module's DB tables directly.
3. Classify every operation and background job in `specs/modules/<module>.module.yaml` using `specs/scaling.yaml#workerSelectionMatrix` (`sync-http`, `async-queue`, `scheduled-cron`, `isolated-worker`, `sse-stream`) with tenant isolation & idempotency rules.
4. Run `pnpm run check:protocol` — confirm DFS cycle check and hierarchy check pass with `0 violations`.
```

### Role 3 — Backend SRP Business, Logical & Worker Engineer
```markdown
Task: Implement `<module>` backend strictly following SRP 6-role separation (`specs/architecture.yaml#backendSrpRoles`) and `prompts/02-BACKEND-LOGIC-PROMPT.md`:
1. `*.transport.ts` — Thin wire adapter ONLY (REST/gRPC-Web/Navree API/Navree Native/SSE); runs `parseSafeJsonPayload()` + maps `DomainError` to HTTP/`grpc-status`.
2. `*.policy.ts` / `input-security.ts` — Server RBAC (`activity:ack`, `recipients:write`, etc.) + `assertSafePlainText` / `assertBoundedPageSize` / `assertNoHierarchyCycle`.
3. `*.service.ts` — Pure transport-agnostic business logic enforcing EVERY `INV-*` invariant, idempotency, and transactional audit trail.
4. `*.repository.ts` — Parameterized tenant-scoped queries (`companyId + workspaceId + domainId + deletedAt IS NULL`), keyset cursors for infinite streams, atomic writes.
5. `*.processor.ts` (when async) — Explicitly passes tenant scope in payload and scopes every query (UI Forge Agent #4 Law).
6. `*.facade.ts` (when consumed by other modules) — Minimal typed public contract matching `specs/integrations.yaml#publicFacades`.
```

### Role 4 — Frontend & Dynamic `UiNode` Engineer
```markdown
Task: Deliver `<module>` UI via the 4-Rung Escalation Ladder with ZERO third-party UI dependencies.
1. Check `specs/components.yaml` (116 mirrored blocks) first — NEVER reinvent or import Radix/MUI/ECharts/TanStack-Table/Framer-Motion.
2. Author `specs/pages/<module>.yaml` using lazy-by-default tabs (`loading: lazy`) and `UiNode` v5 (`ribbon`, `popover`, `hover-card`, `drop-zone`, `infinite-feed`, `gauge`, `adaptive`, `region`).
3. Compile (`pnpm run compile`), pass `pnpm run check:rules && pnpm run check:matrix` (`0` violations across React 19 & Vue 3.5).
```

### Role 5 — Adversarial Security & Multi-Viewport QA Auditor (Superdev + UI Forge Fusion)
```markdown
Task: Prove `<module>` is unbreakable before calling it DONE (no self-graded "looks good"):
1. Run all 10 YAML tier gates + L0 unit tests + Dependency Matrix + React/Vue strict builds (`pnpm run validate:poc`).
2. Fire EVERY `mustReject` payload from `specs/stories/<module>.stories.yaml` against the live running server (XSS `<script>`, `__proto__`, 70KB payload bomb, depth-20 JSON bomb, `pageSize=500`, bad cursor, direct analyst RBAC bypass, cross-tenant workspace switch).
3. Run live browser E2E across BOTH React 19 and Vue 3.5 (`0` console/page errors) and visually inspect Desktop (`1440x1120`), Mobile (`390x844`, `0px` overflow), Dark, and Arabic RTL screenshots.
4. Any `NOT RUN` or exception requires explicit operator sign-off in `ACCEPTANCES.md` (Superdev rule BLD-6) — an agent NEVER writes an acceptance itself.
```
