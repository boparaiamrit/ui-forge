import {
  DEFAULT_THEME_CONFIG,
  resolveThemeVariables,
  THEME_PRESETS,
  type ThemeConfig,
  type ThemeDensity,
  type ThemeMode,
  type ThemePresetId,
  type ThemeRadius,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { ColorPicker } from '../l2-molecules/ColorPicker';
import { ModalDialog } from '../l2-molecules/ModalDialog';
import { RadioGroupField } from '../l2-molecules/RadioGroupField';

export interface ThemeCustomizerProps {
  open: boolean;
  config: ThemeConfig;
  onClose: () => void;
  onChange: (next: ThemeConfig) => void;
}

const MODE_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const RADIUS_OPTIONS = [
  { value: 'sharp', label: 'Sharp' },
  { value: 'default', label: 'Default' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'pill', label: 'Pill' },
];

const DENSITY_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
];

export function ThemeCustomizer({ open, config, onClose, onChange }: ThemeCustomizerProps) {
  const preview = resolveThemeVariables(config, false);
  const activeHex = config.customPrimaryHex ?? preview.vars['--hf-primary'] ?? '#1d4ed8';

  return (
    <ModalDialog
      open={open}
      title="Theme & Token Engine"
      description="Live semantic CSS token customizer with WCAG 2.1 contrast calculation (Navree-aligned)."
      width="md"
      onClose={onClose}
      footer={
        <>
          <Button hierarchy="tertiary" onClick={() => onChange({ ...DEFAULT_THEME_CONFIG })}>
            Reset Defaults
          </Button>
          <Button hierarchy="primary" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">Brand Preset</span>
            <Badge tone={preview.accentContrast >= 4.5 ? 'good' : 'warn'}>
              Contrast {preview.accentContrast}:1
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-theme-preset-btn={preset.id}
                onClick={() =>
                  onChange({ ...config, preset: preset.id as ThemePresetId, customPrimaryHex: undefined })
                }
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                  config.preset === preset.id && !config.customPrimaryHex
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-surface text-foreground hover:bg-surface-muted'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full shrink-0" style={{ backgroundColor: preset.swatch }} />
                <span className="truncate">{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-foreground">Custom Primary Accent</span>
          <ColorPicker
            id="theme-custom-accent"
            value={activeHex}
            onChange={(hex) => onChange({ ...config, customPrimaryHex: hex })}
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-foreground">Appearance Mode</span>
          <RadioGroupField
            name="theme-mode"
            orientation="horizontal"
            value={config.mode}
            options={MODE_OPTIONS}
            onChange={(m) => onChange({ ...config, mode: m as ThemeMode })}
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-foreground">Corner Radius</span>
          <RadioGroupField
            name="theme-radius"
            orientation="horizontal"
            value={config.radius}
            options={RADIUS_OPTIONS}
            onChange={(r) => onChange({ ...config, radius: r as ThemeRadius })}
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-foreground">Control Density</span>
          <RadioGroupField
            name="theme-density"
            orientation="horizontal"
            value={config.density}
            options={DENSITY_OPTIONS}
            onChange={(d) => onChange({ ...config, density: d as ThemeDensity })}
          />
        </div>
      </div>
    </ModalDialog>
  );
}
