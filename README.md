# UI Forge

**Zero-third-party-UI, dual-target (React 19 + Vue 3.5) spec-driven enterprise UI framework and 10-tier YAML governance operating system.**

UI Forge builds complete enterprise web applications from declarative YAML specifications and a deterministic 5-layer building-block hierarchy (`L1 Atoms` -> `L2 Molecules` -> `L3 Compounds` -> `L4 Widgets` -> `L5 Layouts`) with **116 verified components** per framework, built-in **L0 input security guards**, **Arabic RTL + logical CSS tokens**, **Light/Dark themes**, and **zero third-party UI/chart/icon libraries**.

## Packages

| Package | Description |
|---|---|
| `@ui-forge/contracts` | Design tokens (`tokens.css`), L0 input security (`input-security.ts`), Zod schemas, governance & protocol contracts |
| `@ui-forge/react-blocks` | 116 React 19 building blocks (`l1-atoms` through `l5-layouts`: `AppShellLayout`, `SidebarRail`, `CommandPalette`, `DrawerShell`, `DataTableWidget`, `Combobox`, `DropZone`, `Gauge`, `OrgChartCanvas`, `ActivityFeed`, `InfiniteScroll`, `ToastHost`, `TypedConfirmDialog`, and more) |
| `@ui-forge/vue-blocks` | 116 matching Vue 3.5 building blocks with full feature & visual parity |
| `@ui-forge/spec-compiler` | 10-tier YAML specification compiler, protocol checker, and governance rule verifier |
| `@ui-forge/dependency-gate` | Enforces strict downward-only layer imports and 116x2 React/Vue parity matrix |

## Quick Start

```bash
pnpm install
pnpm run verify
```

### Run Reference Apps

```bash
# Mock/PoC API server
pnpm run dev:api

# React 19 showcase
pnpm run dev:react

# Vue 3.5 showcase
pnpm run dev:vue
```

## Architecture & Guides

- [ARCHITECTURE.md](./ARCHITECTURE.md) — 5-layer building block hierarchy & 10-tier YAML governance model
- [docs/BASE-SETUP-AND-COMPONENT-GUIDE.md](./docs/BASE-SETUP-AND-COMPONENT-GUIDE.md) — Full component catalog, tokens, and setup guide
- [specs/](./specs) — Complete YAML specifications (architecture, tokens, components, modules, governance, workflows)

## License

MIT — Copyright (c) 2026 Amritpal Singh ([boparaiamrit](https://github.com/boparaiamrit))
