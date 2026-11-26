# Base Architecture Setup (Navree + gRPC + UI Forge v5) & Living Component Usage Guide

> End-to-end blueprint for standing up a new app or migrating UI Forge modules onto **UI Forge v5 (React 19 + Vue 3.5)** backed by **Navree Rust API**, **gRPC-Web**, or **NestJS REST** — followed by the living **How-to-Use Reference** for our **111 mirrored zero-dependency building blocks**.

---

## 1. Base Architecture Setup (What Needs to Be Set Up First)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  L6  Declarative Page Specs (specs/app.yaml + specs/pages/*.yaml / .json)   │
│      • Navree layoutTree (Stack/Row/Grid/Split/Tabs) + UiNode v5 JSON trees │
│      • Multi-protocol bindings: rest | grpc-web | navree-api | navree-native│
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │  @ui-forge/spec-compiler (Build-Time AOT + Zod)
             ┌──────────────────┴──────────────────┐
             ▼                                     ▼
┌─────────────────────────┐          ┌─────────────────────────┐
│  React 19 + Vite 8 SPA  │          │  Vue 3.5 + Vite 8 SPA   │
│  @ui-forge/react-blocks    │          │  @ui-forge/vue-blocks      │
│  (111 zero-dep blocks)  │          │  (111 zero-dep blocks)  │
└────────────┬────────────┘          └────────────┬────────────┘
             └──────────────────┬─────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  L0  @ui-forge/contracts (Shared Pure TS Core — Zero Framework Deps)           │
│      • tokens.css + theme.ts (WCAG) + i18n + dates.ts + floating.ts         │
│      • transport.ts (Single-flight 401/429 refresh + Multi-Protocol Wire)   │
└──────┬──────────────────────┬───────────────────────┬────────────────────────┘
       │ REST (/v1/*)         │ gRPC-Web (/grpc/*)    │ Navree API & Native
       ▼                      ▼                       ▼
┌────────────────┐   ┌────────────────────┐   ┌───────────────────────────────┐
│ NestJS / REST  │   │ gRPC / Envoy Proxy │   │ Navree Rust Server            │
│ (apps/api)     │   │ (Protobuf + HTTP2) │   │ • /api/openapi.json           │
│                │   │ grpc-status header │   │ • X-Navree-Operation          │
│                │   │                    │   │ • /_navree/native/* (UiNode)  │
└────────────────┘   └────────────────────┘   └───────────────────────────────┘
```

### Bootstrap Checklist (New App or UI Forge Module Host — War-Room 3-Phase Setup)
1. **Multi-YAML Structure (Phase 1 — Define Before Coding):**
   - `specs/protocol.yaml` — Master protocol contract (headers, single-flight auth, REST/gRPC-Web/Navree API/Navree Native/SSE envelopes, `uiVocabVersion`, security invariants). **Always update this file FIRST when a protocol changes.**
   - `specs/contracts/<domain>.contract.yaml` — Backend-to-Frontend domain contract (entities, RBAC permissions, `INV-*` business invariants, and exact multi-protocol operations).
   - `specs/app.yaml` + `specs/pages/<page-id>.yaml` — Pure declarative pages (`layoutTree` + `UiNode` v5 JSON trees).
   - `specs/migrations/<module>.migration.yaml` — Add **ONLY when migrating a legacy system** (legacy routes, removed 3rd-party packages, parity gates, strangler cutover & rollback plan).
   - Validate the entire structure mechanically before writing code: `pnpm run check:protocol && pnpm run compile && pnpm run check:rules && pnpm run check:matrix`.
   - Follow [skills/ui-forge-warroom/SKILL.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/skills/ui-forge-warroom/SKILL.md) and [prompts/02-BACKEND-LOGIC-PROMPT.md](file:///c:/Users/bopar/Security/ui-forge-apps/.worktrees/ui-forge/ui-forge/prompts/02-BACKEND-LOGIC-PROMPT.md) for backend business & logical layer delivery.
2. **Workspace Packages (Monorepo):**
   - `packages/contracts` (`@ui-forge/contracts`) — L0 tokens, schemas (`dsl-schema`, `ui-node-schema`, `protocol-spec`, `layout-grammar`), pure engines, and `transport.ts`. Must declare `"sideEffects": ["*.css"]` so heavy static assets (like the 175-country Natural Earth SVG atlas) tree-shake strictly into lazy widget chunks.
   - `packages/react-blocks` and/or `packages/vue-blocks` — L1–L5 mirrored zero-dep blocks with subpath exports (`./atoms/*`, `./molecules/*`, `./compounds/*`, `./widgets/*`, `./layouts/*`).
   - `packages/spec-compiler` — Validates `specs/protocol.yaml`, `specs/contracts/*.yaml`, `specs/migrations/*.yaml`, and `specs/pages/*.yaml` (`check:protocol` + `compile`) and emits lazy route bundles.
   - `packages/dependency-gate` — CI/pre-push blocker banning 34 third-party UI libraries, enforcing DAG rules, file line caps, and React↔Vue parity.
3. **Backend Gateway / Proxy Setup (for Navree + gRPC + NestJS together):**
   - **REST (NestJS `apps/api`):** Route `/v1/*` directly; forward `Authorization`, `x-workspace-id`, `x-role-profile`.
   - **gRPC-Web (Envoy / ConnectRPC / Tonic-Web):** Expose `/grpc/<package.Service>/<Method>` accepting `application/grpc-web+json` (or binary framing via L0 codec adapter) and returning `grpc-status` headers (`0`=OK, `16`=UNAUTHENTICATED → auto-triggers single-flight token refresh).
   - **Navree Rust Backend (`navree-api` + `navree-native`):**
     - Expose `/api/v1/*` with OpenAPI 3.1 `operationId` matching YAML `operationId` and CORS allowing `x-navree-client`, `x-navree-operation`, `x-navree-native`.
     - For server-driven screens (`mode: server-tree`), expose `/_navree/native/*` returning `{ protocol: "navree-native", vocab: 5, node: UiNode }` — rendered directly by `UiNodeWidget` without shipping new frontend code!
4. **Runtime Boot (`main.tsx` / `main.ts`):**
   - Import `@ui-forge/contracts/tokens.css` once at app root.
   - Call `configureApiBaseUrl(import.meta.env.VITE_API_URL)` (and `registerOfflineAdapter(null)` in production).
   - Mount `<QueryClientProvider>` / `VueQueryPlugin` and render `AppShellLayout` + lazy `COMPILED_ROUTES`.

---

## 2. Living Component Usage Guide ("How to Use Every Block")

### A. Multi-Protocol YAML Data Sources (REST, gRPC-Web, Navree API, Navree Native)

```yaml
# 1. NestJS REST (default)
dataSource:
  protocol: rest
  endpoint: /v1/phishing/campaigns
  queryKey: [phishing, campaigns]

# 2. gRPC-Web (service + rpcMethod required & validated at compile time!)
t: region
id: reg-grpc-feed
protocol: grpc-web
service: hf.activity.v1.ActivityService
rpcMethod: ListEvents
endpoint: /grpc/hf.activity.v1.ActivityService/ListEvents
queryKey: [grpc, activity, events]
params:
  severity: $state.severity

# 3. Navree OpenAPI 3.1 Endpoint
t: region
id: reg-navree-stats
protocol: navree-api
operationId: activity.stats
endpoint: /api/v1/navree/activity-stats
queryKey: [navree, activity, stats]

# 4. Navree Native Server-Authored UiNode Tree (zero frontend code needed!)
t: region
id: reg-native-brief
protocol: navree-native
endpoint: /_navree/native/activity-brief
queryKey: [navree-native, brief]
mode: server-tree
```

### B. Universal `UiNode` v5 + Tabbed `RibbonBar` + `ActivityFeed` + `Adaptive`

Use `type: ui-node` whenever you need a custom Ribbon, Activity Feed, mixed Atom/Molecule dashboard card, or responsive `compact`/`wide` layout without writing a custom `.tsx`/`.vue` widget:
- **Ribbon (`t: ribbon`):** Organizes commands into `tabs → groups → items` (`button`, `toggle-group`, `menu`, `badge`). `toggle-group` writes directly into reactive `state[stateKey]`, which automatically re-queries any `region` referencing `$state.<key>` in `params`.
- **Activity Feed (`t: activity-feed`):** Binds `$data.items` from any REST/gRPC/Navree `region`, renders `Avatar` + `<UserText>` + `Flag` + severity `Badge` + `Acknowledge` mutation button. Enforces `min-h: 240px`.
- **Adaptive (`t: adaptive`):** Declares `compact` (`<768px`) and `wide` (`>=768px`) trees explicitly in JSON.
- **Forward Compatibility (`t: unknown`):** Declares `alt: UiNode` so newer server widgets degrade cleanly on older clients via `downgradeUiNode()`.

### C. Core Block Quick Reference & Reuse Rules (All 111 Mirrored Blocks)

| Block Category | Key Blocks (React & Vue) | How to Use / YAML Type | Mandatory Reuse & Min-Height Rule |
|---|---|---|---|
| **Layout Grammar (L5)** | `Stack`, `Row`, `Grid` (`cols`/`fit`/`ratio`), `Container`, `Section`, `SplitPane`, `TabbedLayout`, `AppShellLayout` | `layout: composed` + `layoutTree` (or `t: stack/row/grid/adaptive` in `UiNode`) | Never inline CSS grids; `SplitPane` applies `flex-basis` only `>=1024px`; `TabbedLayout` scrolls horizontally on mobile; `AppShellLayout` uses `h-dvh`. |
| **Data Tables (L3/L4)** | `DataTableWidget`, `TableBody`, `TableToolbar`, `TableFilterBar`, `TablePagination`, `TableBulkBar` | `type: data-table` | Always keep `minHeightPx >= 260` (200 in dense cards) + opaque sticky `<thead>`; never wrap `CardSurface` in `overflow-hidden` if non-portaled toolbar popovers live inside. |
| **Forms & Pickers (L2/L3/L4)** | `FormWidget`, `WizardWidget`, `Combobox`, `RemoteCombobox`, `SearchableMultiSelect`, `DatePicker`, `DateRangePicker`, `TimePicker`, `PhoneInput`, `ColorPicker`, `InputOtp`, `Slider`, `TagInput`, `FileUpload`, `ToggleGroup` | `type: form` / `type: wizard` | Never use `<select>` (`<=4` options -> `radio`, `>5` -> `combobox`, growing/DB list -> `remote-combobox` with `resolveOption`). Always pass workspace `timeZone` to date pickers. |
| **Charts & Maps (L1–L4)** | `ChartWidget`, `ChartCanvas` (Line/Area/Bar/Donut/Funnel), `Sparkline`, `Meter`, `Gauge`, `CalendarHeatmap`, `GeoMapWidget`, `WorldMapCanvas` (175 Natural Earth countries) | `type: chart` / `type: telemetry` / `type: geo-map` | `ChartCanvas` requires `min-h >= 200px` and always ships the accessible Data Table toggle. `GeoMapWidget` stays `loading: lazy` so the 103 kB Natural Earth atlas never enters the main chunk. |
| **Editors, Media & Docs (L1–L4)** | `EditorWidget`, `RichTextEditor` (`NodeEditor`), `HtmlStudioCanvas`, `QrCode`, `MarkdownView`, `DocumentViewer`, `ImageCropDialog`, `MediaToolsWidget` | `type: editor` / `type: media-tools` / `t: qr, markdown` | `RichTextEditor` clamps `clamp(180px, 32dvh, heightPx)` with wrapping `.ne-toolbar`. Always preview untrusted HTML in `HtmlPreviewFrame` (`sandbox=""`). |
| **Workflow, Kanban, Org, AI & Voice (L2–L4)** | `KanbanWidget` (`SortableBoard`), `FlowWidget` (`FlowCanvas`), `OrgChartWidget` (`OrgChartCanvas`), `AiAssistantWidget` (`ChatThread`), `VoiceConsoleWidget` (`AudioWaveform`), `RuleBuilderWidget` | `type: kanban / flow / org-chart / ai-chat / voice-console / rule-builder` | `SortableBoard` glides horizontally on `<768px` and always keeps keyboard/tap move buttons alongside HTML5 DnD. `OrgChartCanvas` uses sibling `<button>`s (never nested interactive roles). |
| **Overlays & Navigation (L2/L3)** | `DropdownMenu`, `ContextMenu`, `ModalDialog`, `DrawerShell`, `TypedConfirmDialog`, `CommandPalette`, `ToastHost`, `RibbonBar`, `SidebarRail`, `PageHeader` | `drawers:` / `action.confirm` / `t: ribbon` | Portal/Teleport to `document.body`, position menus via L0 `computeFloatingPosition()`, cap dialogs at `max-h-[90dvh]`, and restore trigger focus on close. |

---

## 3. Update Protocol (Whenever You Add or Change a Component or Wire Protocol)

1. **If a protocol/DTO/RPC changed:** Update `specs/protocol.yaml` and/or `specs/contracts/<domain>.contract.yaml` **FIRST** and run `pnpm run check:protocol` (`0 violations`).
2. Update `packages/contracts/src/component-matrix.ts` (and `ui-node-schema.ts` if composable from JSON).
3. Keep React 19 & Vue 3.5 implementations 100% mirrored.
4. Update the relevant table row in **Section 2C above** with any new prop, protocol option, or reuse constraint.
5. Run `pnpm run validate:poc` — every gate (`test:core`, `check:protocol`, `compile`, `check:rules`, `check:matrix`, `typecheck:react`, `typecheck:vue`, `build:react`, `build:vue`, and all **60 live Chrome E2E checks**) must exit `0`.
