# UI Forge UI Forge v5 — Protocol-First Universal `UiNode` JSON & Zero-Third-Party Framework

> Standalone, reusable, dual-target (**React 19 + Vite 8** AND **Vue 3.5 + Vite 8**) spec-driven building-block framework with **ZERO third-party UI, chart, table, icon, error-boundary, drag-and-drop, flow-graph, QR, markdown, geo-map, voice-UI, tree, cropper, ribbon, or floating-popover dependencies**.
>
> Built around the **War-Room + Superdev 3-Phase Protocol-First Operating System** (**Define 10-Tier Multi-YAML Structure → Mechanically Validate Structure & DAGs → Build Backend & Frontend**):
> - **10-Tier Full-Stack Engineering Governance YAML Suite:** `specs/system.yaml` (Tier 1) → `specs/architecture.yaml` (Tier 2: BE-vs-FE boundary + 6-role Backend SRP) → `specs/protocol.yaml` (Tier 3) → `specs/components.yaml` (Tier 4) → `specs/scaling.yaml` (Tier 5: `1k→10M` scaling tiers, 5-class Worker Selection Matrix, hard input ceilings) → `specs/integrations.yaml` (Tier 6: 4-tier Module Hierarchy `0 Kernel → 3 Intelligence`, public facades, DFS acyclicity) → `specs/modules/*.module.yaml` (Tier 7) → `specs/contracts/*.contract.yaml` (Tier 8) → `specs/stories/*.stories.yaml` (Tier 9: 100% operation PASS + adversarial MUST-REJECT specs) → `specs/app.yaml` + `specs/pages/*.yaml` + optional `specs/migrations/*.yaml` (Tier 10).
> - **116 mirrored zero-dep building blocks (`232` files across React 19 + Vue 3.5)** covering **100% of UI Forge's 682 routes (`917/917` usages across all 19 categories)** + **100% shadcn/ui parity** (`Alert`, `Popover`, `HoverCard`, `DropZone`, `InfiniteScroll`, `CommandPalette`, `ToastHost`, L0 CSS motion keyframes) + **Universal `UiNode` v5 JSON Composition** (33 closed node kinds, `RibbonBar`, `ActivityFeed`, `ToggleGroup`, `Adaptive`, `Region`, `Unknown -> alt` downgrade) + **240° Precision Radial Gauge** & smooth Bézier charts.
> - **Multi-Protocol Transport Core (`L0`):** `rest`, `grpc-web` (`application/grpc-web+json` + `grpc-status` map), `navree-api` (OpenAPI 3.1 `operationId`), `navree-native` (`x-navree-native: 1` server-authored `UiNode` trees), and `sse`.
>
> **Only runtime dependencies in `@ui-forge/react-blocks` & `@ui-forge/vue-blocks`:** `@tanstack/react-query` / `@tanstack/vue-query` (server-state cache) + our own vendored `node-editor` (zero-dependency WYSIWYG).
> **Mechanically banned (`34` packages blocked by `@ui-forge/dependency-gate`):** `@base-ui/*`, `reka-ui`, `@radix-ui/*`, `@floating-ui/*`, `echarts`, `chart.js`, `recharts`, `lucide-react`, `lucide-vue-next`, `@tanstack/react-table`, `@tanstack/vue-table`, `react-error-boundary`, `@dnd-kit/*`, `@xyflow/*`, `@vue-flow/*`, `framer-motion`, `qrcode`, `react-markdown`, `remark-gfm`, `@assistant-ui/*`, `react-simple-maps`, `@livekit/components-react`, `pdfjs-dist`, `jspdf`, `html2canvas`, `d3-hierarchy`, `dagre`, `react-easy-crop`, `cmdk`, `react-day-picker`, `country-flag-icons`, `libphonenumber-js`, `sonner`, `react-resizable-panels`.

---

## 1. Complete 10-Tier Full-Stack Engineering Governance YAML Suite

```
ui-forge/
├── specs/
│   ├── system.yaml                          # [Tier 1] Product identity, environments, bundle/mobile/WCAG SLOs, security & release policy
│   ├── architecture.yaml                    # [Tier 2] Frontend L0-L6 DAG, BE-vs-FE Ownership Boundary, 6-Role Backend SRP & anti-shortcut bans
│   ├── protocol.yaml                        # [Tier 3] Wire headers, 401->429 auth, REST/gRPC/Navree/SSE & vocab (UPDATE FIRST!)
│   ├── components.yaml                      # [Tier 4] Design tokens, visual quality contracts, min-heights, a11y & shadcn/UiNode catalog (116 blocks)
│   ├── scaling.yaml                         # [Tier 5] Input ceilings (64KB/10MB/depth-16/BE-7), T1-T3 scaling tiers & 5-class Worker Selection Matrix
│   ├── integrations.yaml                    # [Tier 6] 4-tier Module Hierarchy (0 Kernel->3 Intelligence), public facades, domain events & DAG rules
│   ├── modules/                             # [Tier 7] Full-stack vertical modules (DB tables, 3-layer BE, queues, FE route, E2E)
│   │   ├── activity.module.yaml
│   │   └── recipients.module.yaml           # Full UI Forge Recipients module proof (Directory, DropZone, ML Cohort, Cursor Audit, Groups, OrgChart)
│   ├── contracts/                           # [Tier 8] Shared Backend <-> Frontend entities, permissions, INV-* invariants & operations
│   │   ├── activity.contract.yaml
│   │   └── recipients.contract.yaml
│   ├── stories/                             # [Tier 9] Executable User Stories with 100% operation PASS + adversarial MUST-REJECT coverage
│   │   ├── activity.stories.yaml
│   │   └── recipients.stories.yaml
│   ├── app.yaml                             # [Tier 10] Shell, navigation, workspaces, RBAC roles, route registry
│   ├── pages/                               # [Tier 10] 7 pure declarative YAML pages (layoutTree + 100%-JSON UiNode v5)
│   │   ├── recipients.yaml                  # 4-tab lazy-by-default UI Forge Recipients Command Center
│   │   ├── activity-studio.yaml             # RibbonBar + gRPC-Web ActivityFeed + Navree API KPIs + Navree Native server tree
│   │   └── ... (dashboard, campaigns, campaign-detail, studio, domain-lab)
│   └── migrations/                          # [Tier 10 Optional] Add ONLY when migrating a legacy system/module
│       ├── legacy-module.migration.example.yaml
│       └── recipients.migration.yaml
├── packages/contracts/src/
│   ├── input-security.ts                    # L0 zero-dep adversarial input guard (XSS, __proto__, 64KB, depth-16, BE-7, hierarchy cycle)
│   └── governance-specs.ts                  # L0 10-Tier Zod schemas + DFS cycle/hierarchy/story-coverage compiler checks
├── packages/poc-api-server/src/modules/     # Structured 3-layer reference backends (repository -> service -> transport)
│   ├── activity/{activity.repository.ts, activity.service.ts, activity.transport.ts}
│   └── recipients/{recipients.repository.ts, recipients.service.ts, recipients.transport.ts}
├── skills/ui-forge-warroom/SKILL.md         # Reusable 10-Tier War-Room + Superdev Operating System skill
├── prompts/
│   ├── 00-SYSTEM-PROMPT.md                  # Master System Prompt (architecture, zero-dep, catalog discovery, scalability)
│   ├── 01-FUNCTION-PROMPTS.md               # Engineering Function Prompts A-F
│   ├── 02-BACKEND-LOGIC-PROMPT.md           # Double-checked Backend Business, Logical, Scalability & ML Prompt
│   └── 03-ENGINEERING-FUNCTIONS-AND-STORIES-PLAYBOOK.md # BE/FE split, Worker matrix, 4-Rung UI Ladder & exact role prompts
└── docs/BASE-SETUP-AND-COMPONENT-GUIDE.md   # Base architecture setup + living How-to-Use reference
```

---

## 2. Architectural Layers (Strict DAG, Zero Sibling Coupling, Zero 3rd-Party UI Deps)

| Layer | Folder | Allowed Imports | Max Lines / File | Count (Per Target) | Blocks |
|---|---|---|---:|---:|---|
| **L0** | `packages/contracts` | L0 only | 520 | **27 modules** | Semantic CSS tokens (`tokens.css`), Theme Engine (WCAG), Wall-Clock Dates & Digit Folding, Boolean Filter Tree AST, Table URL/Views & Core Engine, Navree Layout Grammar, Inline SVG Icon Registry (68+ paths), Inline SVG Flag & E.164 Phone Engine (18 flags), Pure SVG Charts Engine (Cartesian, Donut, Funnel, Gauge, Sparkline, LTTB, Heatmap), Sortable/Kanban WIP Engine, Flow DAG Cubic-Bezier Engine, ISO/IEC 18004 QR Reed-Solomon Encoder, Safe GFM Markdown AST Parser, Natural Earth 110m 175-Country World Atlas (`world-atlas-data.ts` + `map-engine.ts`), SVG Audio Waveform Engine, Reingold-Tilford Org-Chart Layout Engine, Canvas Image Crop Math Engine, Viewport-Aware Floating Positioning Engine (`floating.ts`), **Universal `UiNode` v5 Schema & Lossless Downgrade (`ui-node-schema.ts`)**, **Protocol-First Multi-YAML Validator (`protocol-spec.ts` + `platform-specs.ts` + `governance-specs.ts`)**, **Adversarial Input Security Guards (`input-security.ts`)**, Versioned Zod DSL **v5**, i18n, SSE & Multi-Protocol Transport (`rest`, `grpc-web`, `navree-api`, `navree-native`) |
| **L1** | `l1-atoms` | L0 | 160 | **22** | `Avatar`, `Badge`, `Button`, `CalendarGrid`, `CardSurface`, `Checkbox`, `Flag`, `HtmlPreviewFrame`, `Icon`, `Input`, `Kbd`, `Label`, `Meter`, `ProgressBar`, `QrCode`, `Radio`, `Separator`, `Skeleton`, `Sparkline`, `Switch`, `Textarea`, `UserText` |
| **L2** | `l2-molecules` | L0, L1 | 260 | **42** | `Accordion`, `ActionBar`, **`Alert`**, `AudioWaveform`, `CalendarHeatmap`, `CheckboxGroupField`, `ColorPicker`, `Combobox`, `ContextMenu`, `DatePicker`, `DateRangePicker`, `DocumentViewer`, **`DropZone`**, `DropdownMenu`, `EmptyState`, `ErrorCard`, `FileUpload`, `FormField`, `Gauge` (240° precision dial), **`HoverCard`**, `ImageCropDialog`, **`InfiniteScroll`**, `InputOtp`, `MarkdownView`, `ModalDialog`, `PasswordInput`, `PhoneInput`, **`Popover`**, `RadioGroupField`, `RemoteCombobox`, `RichTextEditor`, `SearchInput`, `SearchableMultiSelect`, `Slider`, `StatTile`, `TagInput`, `TimePicker`, `Timeline`, `ToastHost`, `ToggleGroup`, `Tooltip`, `TypedConfirmDialog` |
| **L3** | `l3-compounds` | L0, L1, L2 | 320 | **21** | **`ActivityFeed`**, `ChartCanvas`, `ChatThread`, `CommandPalette`, `DrawerShell`, `FilterRuleBuilder`, `FlowCanvas`, `FormSection`, `HtmlStudioCanvas`, `OrgChartCanvas`, `PageHeader`, **`RibbonBar`**, `SidebarRail`, `SortableBoard`, `TableBody`, `TableBulkBar`, `TableFilterBar`, `TablePagination`, `TableToolbar`, `ThemeCustomizer`, `WorldMapCanvas` |
| **L4** | `l4-widgets` | L0, L1, L2, L3 | 350 | **20** | `WidgetBoundary`, `KpiGridWidget`, `DataTableWidget`, `FormWidget`, `WizardWidget`, `ChartWidget`, `DetailCardWidget`, `EditorWidget`, `RuleBuilderWidget`, `GalleryWidget`, `KanbanWidget`, `FlowWidget`, `TelemetryWidget`, `AiAssistantWidget`, `GeoMapWidget`, `VoiceConsoleWidget`, `OrgChartWidget`, `MediaToolsWidget`, **`UiNodeWidget`**, `CustomSlotWidget` |
| **L5** | `l5-layouts` | L0, L1, L2, L3 | 260 | **11** | Navree Composable Grammar: `Stack`, `Row`, `Grid` (`cols` / `fit` / `ratio`), `Container`, `Section`, `SplitPane` + Page Shells (`AppShellLayout` `h-dvh`, `DashboardGridLayout`, `SplitDetailLayout`, `SingleColumnLayout`, `TabbedLayout`) |
| **L6** | `specs/**/*.yaml` | L0, L4, L5 | 450 | 7 pages + contracts + protocol | Validated by `check:protocol` + compiled by `@ui-forge/spec-compiler` |

---

## 3. Mechanical Gates & Measured v5 Proof (`pnpm run validate:poc`)

1. **`test:core`** — Deterministic L0 transcript suite (**19/19 suites PASS**, including `UiNode` v5 gRPC-Web validation, adversarial `input-security.ts` XSS/`__proto__`/64KB/depth-16/BE-7/manager-cycle guards, and `governance-specs.ts` DFS cycle + hierarchy + story-coverage detection).
2. **`check:protocol`** — **10-Tier Multi-YAML Governance & Conformance Gate**: validates `specs/system.yaml`, `specs/architecture.yaml`, `specs/protocol.yaml`, `specs/components.yaml`, `specs/scaling.yaml`, `specs/integrations.yaml` (DFS acyclicity + lower→higher tier enforcement + facade consumer allow-lists), `specs/modules/*.module.yaml`, `specs/contracts/*.contract.yaml`, `specs/stories/*.stories.yaml` (100% operation PASS + MUST-REJECT coverage), `specs/pages/*.yaml`, and `specs/migrations/*.yaml` (`0` violations).
3. **`compile`** — Compiles 7 YAML pages (`layoutTree` + `UiNode` v5) into strictly typed lazy React 19 & Vue 3.5 routes.
4. **`check:rules`** — Negative semantic rules gate.
5. **`check:matrix`** — Scans `package.json` AND every source file in `react-blocks` & `vue-blocks`; enforces **`no-third-party-ui-deps`** (34 banned packages), DAG layer imports, zero sibling imports, file line caps, zero `?? []`/`?? {}`, zero raw `fetch(`, zero raw `<select>`/`<textarea>`/`type="date"`, and **100% React↔Vue parity (`116/116` blocks = `232` files, `0` violations)**.
6. **`typecheck:react` & `typecheck:vue`** — Strict TypeScript + `vue-tsc`.
7. **`build:react` & `build:vue`** — Production Vite 8 builds (`sideEffects: ["*.css"]` keeps the 175-country Natural Earth atlas strictly in lazy `GeoMapWidget`):
   - **React 19 + Vite 8:** `entry = 357.5 kB` | `ChartWidget = 8.0 kB` | `EditorWidget = 3.8 kB` | `GeoMapWidget = 103.2 kB` (lazy)
   - **Vue 3.5 + Vite 8:** **`entry = 120.5 kB`** | `ChartWidget = 10.1 kB` | `EditorWidget = 4.9 kB` | `GeoMapWidget = 104.2 kB` (lazy)
8. **Headless Chrome E2E (32 checks × 2 targets = 64 live assertions, Desktop `1440×900` + Mobile `390×844`)** — Verified **100% PASS** (`32/32 React`, `32/32 Vue`, **`0` unexpected console/page errors**), including full UI Forge Recipients module proof + **live adversarial security attack suite** (XSS `<script>` -> `400 UNSAFE_INPUT`, `__proto__` -> `400 PROTOTYPE_POLLUTION_BLOCKED` + `grpc-status: 3`, 70KB JSON bomb -> `413 PAYLOAD_TOO_LARGE`, depth-20 JSON -> `400 JSON_TOO_DEEP`, `pageSize=500` -> `400 INVALID_ARGUMENT`, and direct `analyst` RBAC bypass -> `403 PERMISSION_DENIED`).

---

## 4. Running Locally

```bash
cd ui-forge
pnpm run check:protocol                       # Phase 2 10-Tier Multi-YAML Governance & Conformance Gate
pnpm run validate:poc                         # All 9 static/10-tier-YAML/build gates + 64 live Chrome E2E checks
pnpm exec tsx scripts/capture-visual-proof.ts # Capture all 41 desktop + 390px mobile visual proof PNGs
pnpm exec tsx scripts/build-world-atlas.ts    # Re-generate Natural Earth 110m CC0 SVG world atlas
pnpm run dev:api                              # Local multi-protocol HTTP + gRPC-Web + Navree + SSE server (:4901)
pnpm run dev:react                            # React 19 + Vite 8 app (:5173)
pnpm run dev:vue                              # Vue 3.5 + Vite 8 app (:5174)
```
