import { lookupCountry, UNKNOWN_FLAG_SVG } from '@ui-forge/contracts';

export type FlagShape = 'rect' | 'square' | 'round';
export type FlagSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface FlagProps {
  code: string;
  shape?: FlagShape;
  size?: FlagSize;
  decorative?: boolean;
  label?: string;
}

const WIDTH_PX: Record<FlagSize, number> = { xs: 20, sm: 24, md: 32, lg: 40, xl: 48 };

export function Flag({ code, shape = 'rect', size = 'sm', decorative = false, label }: FlagProps) {
  const country = lookupCountry(code);
  const w = WIDTH_PX[size];
  const h = shape === 'rect' ? Math.round(w * 0.75) : w;
  const accessibleName = label ?? country?.name ?? `Unknown flag (${code})`;
  const radiusClass = shape === 'round' ? 'rounded-full' : 'rounded-[3px]';

  return (
    <span
      data-slot="flag"
      data-country={country?.code ?? 'UNKNOWN'}
      data-state={country ? 'known' : 'unknown'}
      className={`inline-flex shrink-0 overflow-hidden border border-border/70 ${radiusClass}`}
      style={{ width: `${w}px`, height: `${h}px` }}
    >
      <svg
        viewBox="0 0 640 480"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role={decorative ? undefined : 'img'}
        aria-hidden={decorative || undefined}
        aria-label={decorative ? undefined : accessibleName}
        dangerouslySetInnerHTML={{ __html: country ? country.svgInner : UNKNOWN_FLAG_SVG }}
      />
    </span>
  );
}
