/**
 * L0 — Typed Runtime Theme Engine (Navree-Aligned)
 *
 * Pure TypeScript color math, strict hex parsing (blocks untrusted CSS injection),
 * WCAG 2.1 contrast calculation, named presets, radius & density tokens, and
 * framework-agnostic document token application.
 */

export type ThemePresetId =
  | 'hf-blue'
  | 'navree-emerald'
  | 'slate'
  | 'crimson'
  | 'amber'
  | 'violet';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemeRadius = 'sharp' | 'default' | 'rounded' | 'pill';
export type ThemeDensity = 'compact' | 'comfortable' | 'spacious';

export interface ThemeConfig {
  preset: ThemePresetId;
  mode: ThemeMode;
  customPrimaryHex?: string;
  radius: ThemeRadius;
  density: ThemeDensity;
}

export interface ThemePalette {
  bg: string;
  fg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  primary: string;
  ring: string;
  secondary: string;
  secondaryFg: string;
  muted: string;
  mutedFg: string;
  success: string;
  warning: string;
  destructive: string;
}

export interface ThemePresetDefinition {
  id: ThemePresetId;
  label: string;
  swatch: string;
  light: ThemePalette;
  dark: ThemePalette;
}

export const THEME_PRESETS: readonly ThemePresetDefinition[] = [
  {
    id: 'hf-blue',
    label: 'UI Forge Blue',
    swatch: '#1d4ed8',
    light: {
      bg: '#f8fafc', fg: '#0f172a', surface: '#ffffff', surfaceMuted: '#f1f5f9',
      border: '#e2e8f0', primary: '#1d4ed8', ring: '#2563eb',
      secondary: '#f1f5f9', secondaryFg: '#0f172a', muted: '#f1f5f9', mutedFg: '#64748b',
      success: '#16a34a', warning: '#d97706', destructive: '#dc2626',
    },
    dark: {
      bg: '#090d16', fg: '#f8fafc', surface: '#111827', surfaceMuted: '#1e293b',
      border: '#273449', primary: '#3b82f6', ring: '#60a5fa',
      secondary: '#1e293b', secondaryFg: '#f8fafc', muted: '#1e293b', mutedFg: '#94a3b8',
      success: '#22c55e', warning: '#f59e0b', destructive: '#ef4444',
    },
  },
  {
    id: 'navree-emerald',
    label: 'Navree Emerald',
    swatch: '#0b7a3e',
    light: {
      bg: '#f7f8f7', fg: '#0a0e0c', surface: '#ffffff', surfaceMuted: '#eff1f0',
      border: '#dfe3e0', primary: '#0b7a3e', ring: '#0b7a3e',
      secondary: '#eff1f0', secondaryFg: '#0a0e0c', muted: '#eff1f0', mutedFg: '#55615b',
      success: '#096835', warning: '#7e5200', destructive: '#9e2119',
    },
    dark: {
      bg: '#040605', fg: '#e9efeb', surface: '#0a0e0c', surfaceMuted: '#111714',
      border: '#1c2420', primary: '#3dff8f', ring: '#3dff8f',
      secondary: '#16201b', secondaryFg: '#e9efeb', muted: '#111714', mutedFg: '#8a968f',
      success: '#3dff8f', warning: '#ffbf5e', destructive: '#ff6b6b',
    },
  },
  {
    id: 'slate',
    label: 'Graphite Slate',
    swatch: '#334155',
    light: {
      bg: '#f8fafc', fg: '#0f172a', surface: '#ffffff', surfaceMuted: '#f1f5f9',
      border: '#cbd5e1', primary: '#1e293b', ring: '#334155',
      secondary: '#f1f5f9', secondaryFg: '#0f172a', muted: '#f1f5f9', mutedFg: '#64748b',
      success: '#15803d', warning: '#b45309', destructive: '#b91c1c',
    },
    dark: {
      bg: '#09090b', fg: '#fafafa', surface: '#18181b', surfaceMuted: '#27272a',
      border: '#3f3f46', primary: '#e4e4e7', ring: '#a1a1aa',
      secondary: '#27272a', secondaryFg: '#fafafa', muted: '#27272a', mutedFg: '#a1a1aa',
      success: '#22c55e', warning: '#f59e0b', destructive: '#ef4444',
    },
  },
  {
    id: 'crimson',
    label: 'Red Team Crimson',
    swatch: '#be123c',
    light: {
      bg: '#fffbfa', fg: '#1c1917', surface: '#ffffff', surfaceMuted: '#f5f5f4',
      border: '#e7e5e4', primary: '#be123c', ring: '#e11d48',
      secondary: '#f5f5f4', secondaryFg: '#1c1917', muted: '#f5f5f4', mutedFg: '#78716c',
      success: '#15803d', warning: '#b45309', destructive: '#b91c1c',
    },
    dark: {
      bg: '#0c0a09', fg: '#fafaf9', surface: '#1c1917', surfaceMuted: '#292524',
      border: '#44403c', primary: '#fb7185', ring: '#fda4af',
      secondary: '#292524', secondaryFg: '#fafaf9', muted: '#292524', mutedFg: '#a8a29e',
      success: '#4ade80', warning: '#fbbf24', destructive: '#f87171',
    },
  },
  {
    id: 'amber',
    label: 'Desert Amber',
    swatch: '#b45309',
    light: {
      bg: '#fffdf7', fg: '#1c1917', surface: '#ffffff', surfaceMuted: '#f5f5f4',
      border: '#e7e5e4', primary: '#b45309', ring: '#d97706',
      secondary: '#f5f5f4', secondaryFg: '#1c1917', muted: '#f5f5f4', mutedFg: '#78716c',
      success: '#15803d', warning: '#b45309', destructive: '#dc2626',
    },
    dark: {
      bg: '#0c0a09', fg: '#fafaf9', surface: '#1c1917', surfaceMuted: '#292524',
      border: '#44403c', primary: '#f59e0b', ring: '#fbbf24',
      secondary: '#292524', secondaryFg: '#fafaf9', muted: '#292524', mutedFg: '#a8a29e',
      success: '#4ade80', warning: '#fbbf24', destructive: '#f87171',
    },
  },
  {
    id: 'violet',
    label: 'Royal Violet',
    swatch: '#6d28d9',
    light: {
      bg: '#faf9ff', fg: '#0f172a', surface: '#ffffff', surfaceMuted: '#f3f4f6',
      border: '#e5e7eb', primary: '#6d28d9', ring: '#7c3aed',
      secondary: '#f3f4f6', secondaryFg: '#0f172a', muted: '#f3f4f6', mutedFg: '#6b7280',
      success: '#16a34a', warning: '#d97706', destructive: '#dc2626',
    },
    dark: {
      bg: '#0b0a14', fg: '#f8fafc', surface: '#141226', surfaceMuted: '#1f1c36',
      border: '#312c54', primary: '#a78bfa', ring: '#c4b5fd',
      secondary: '#1f1c36', secondaryFg: '#f8fafc', muted: '#1f1c36', mutedFg: '#9ca3af',
      success: '#4ade80', warning: '#fbbf24', destructive: '#f87171',
    },
  },
];

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  preset: 'hf-blue',
  mode: 'light',
  radius: 'default',
  density: 'comfortable',
};

const RADIUS_SCALE: Record<ThemeRadius, { sm: string; md: string; lg: string }> = {
  sharp: { sm: '0.125rem', md: '0.25rem', lg: '0.375rem' },
  default: { sm: '0.375rem', md: '0.5rem', lg: '0.75rem' },
  rounded: { sm: '0.5rem', md: '0.75rem', lg: '1rem' },
  pill: { sm: '0.75rem', md: '1rem', lg: '1.25rem' },
};

const DENSITY_SCALE: Record<ThemeDensity, { controlH: string; controlHSm: string; pagePad: string }> = {
  compact: { controlH: '1.875rem', controlHSm: '1.625rem', pagePad: '1rem' },
  comfortable: { controlH: '2.25rem', controlHSm: '2rem', pagePad: '1.5rem' },
  spacious: { controlH: '2.625rem', controlHSm: '2.25rem', pagePad: '2rem' },
};

export interface RgbTuple {
  r: number;
  g: number;
  b: number;
}

/** Strict #RGB / #RRGGBB parser (blocks CSS injection, returns null on invalid input). */
export function parseHexColor(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1]!;
    const g = trimmed[2]!;
    const b = trimmed[3]!;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

export function hexToRgb(hex: string): RgbTuple | null {
  const norm = parseHexColor(hex);
  if (!norm) return null;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

function channelLuminance(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return 0.2126 * channelLuminance(rgb.r) + 0.7152 * channelLuminance(rgb.g) + 0.0722 * channelLuminance(rgb.b);
}

/** WCAG 2.1 contrast ratio between two hex colors (1..21). */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

/** Picks highest-contrast foreground (#ffffff or #0a0e0c) for a given fill hex. */
export function pickReadableForeground(bgHex: string): string {
  return contrastRatio(bgHex, '#0a0e0c') >= contrastRatio(bgHex, '#ffffff') ? '#0a0e0c' : '#ffffff';
}

export function isEffectiveDark(mode: ThemeMode, systemPrefersDark = false): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return systemPrefersDark;
}

export function resolveThemeVariables(
  config: ThemeConfig,
  systemPrefersDark = false,
): { dark: boolean; vars: Record<string, string>; accentContrast: number } {
  const dark = isEffectiveDark(config.mode, systemPrefersDark);
  const preset = THEME_PRESETS.find((p) => p.id === config.preset) ?? THEME_PRESETS[0]!;
  const pal = dark ? preset.dark : preset.light;
  const primary = parseHexColor(config.customPrimaryHex) ?? pal.primary;
  const primaryFg = pickReadableForeground(primary);
  const radii = RADIUS_SCALE[config.radius] ?? RADIUS_SCALE.default;
  const density = DENSITY_SCALE[config.density] ?? DENSITY_SCALE.comfortable;

  const vars: Record<string, string> = {
    '--hf-bg': pal.bg,
    '--hf-fg': pal.fg,
    '--hf-surface': pal.surface,
    '--hf-surface-muted': pal.surfaceMuted,
    '--hf-border': pal.border,
    '--hf-primary': primary,
    '--hf-primary-fg': primaryFg,
    '--hf-ring': primary,
    '--hf-secondary': pal.secondary,
    '--hf-secondary-fg': pal.secondaryFg,
    '--hf-muted': pal.muted,
    '--hf-muted-fg': pal.mutedFg,
    '--hf-success': pal.success,
    '--hf-warning': pal.warning,
    '--hf-destructive': pal.destructive,
    '--hf-destructive-fg': pickReadableForeground(pal.destructive),
    '--hf-radius-sm': radii.sm,
    '--hf-radius-md': radii.md,
    '--hf-radius-lg': radii.lg,
    '--hf-control-h': density.controlH,
    '--hf-control-h-sm': density.controlHSm,
    '--hf-page-pad': density.pagePad,
  };

  return {
    dark,
    vars,
    accentContrast: contrastRatio(primary, primaryFg),
  };
}

const THEME_STORAGE_KEY = 'hf-forge:theme-v2';

export function applyThemeToDocument(config: ThemeConfig): { dark: boolean; accentContrast: number } {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const { dark, vars, accentContrast } = resolveThemeVariables(config, prefersDark);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.themePreset = config.preset;
    root.dataset.themeDensity = config.density;
    root.dataset.themeRadius = config.radius;
    for (const [k, v] of Object.entries(vars)) {
      root.style.setProperty(k, v);
    }
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // storage disabled
  }
  return { dark, accentContrast };
}

export function loadSavedTheme(): ThemeConfig {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_THEME_CONFIG };
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_CONFIG };
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    return {
      preset: THEME_PRESETS.some((p) => p.id === parsed.preset) ? (parsed.preset as ThemePresetId) : DEFAULT_THEME_CONFIG.preset,
      mode: parsed.mode === 'light' || parsed.mode === 'dark' || parsed.mode === 'system' ? parsed.mode : DEFAULT_THEME_CONFIG.mode,
      customPrimaryHex: parseHexColor(parsed.customPrimaryHex) ?? undefined,
      radius: parsed.radius && parsed.radius in RADIUS_SCALE ? parsed.radius : DEFAULT_THEME_CONFIG.radius,
      density: parsed.density && parsed.density in DENSITY_SCALE ? parsed.density : DEFAULT_THEME_CONFIG.density,
    };
  } catch {
    return { ...DEFAULT_THEME_CONFIG };
  }
}
