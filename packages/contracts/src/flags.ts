/**
 * L0 — Zero-Dependency Inline SVG Flag & Country Dialing Registry (Navree flag.rs architecture)
 *
 * Pure geometric 4:3 inline SVGs (viewBox 0 0 640 480) + country dial codes + E.164 formatter.
 * Zero CDN calls, zero icon font dependencies, clean unknown-code fallback.
 */

import { foldLocalizedDigits } from './dates';

export interface CountrySpec {
  code: string;
  name: string;
  dialCode: string;
  svgInner: string;
}

export const UNKNOWN_FLAG_SVG =
  '<rect width="640" height="480" fill="currentColor" fill-opacity=".08"/><path d="M0 0l640 480M640 0L0 480" stroke="currentColor" stroke-opacity=".3" stroke-width="18" fill="none"/>';

export const COUNTRIES: readonly CountrySpec[] = [
  {
    code: 'AE',
    name: 'United Arab Emirates',
    dialCode: '+971',
    svgInner: '<rect width="640" height="160" fill="#00732f"/><rect y="160" width="640" height="160" fill="#ffffff"/><rect y="320" width="640" height="160" fill="#000000"/><rect width="180" height="480" fill="#ff0000"/>',
  },
  {
    code: 'IN',
    name: 'India',
    dialCode: '+91',
    svgInner: '<rect width="640" height="160" fill="#ff9933"/><rect y="160" width="640" height="160" fill="#ffffff"/><rect y="320" width="640" height="160" fill="#138808"/><circle cx="320" cy="240" r="52" fill="none" stroke="#000080" stroke-width="12"/><circle cx="320" cy="240" r="12" fill="#000080"/>',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    svgInner: '<rect width="640" height="480" fill="#012169"/><path d="M0 0l640 480M640 0L0 480" stroke="#fff" stroke-width="80"/><path d="M0 0l640 480M640 0L0 480" stroke="#c8102e" stroke-width="44"/><path d="M320 0v480M0 240h640" stroke="#fff" stroke-width="128"/><path d="M320 0v480M0 240h640" stroke="#c8102e" stroke-width="76"/>',
  },
  {
    code: 'US',
    name: 'United States',
    dialCode: '+1',
    svgInner: '<rect width="640" height="480" fill="#ffffff"/><path d="M0 18h640M0 92h640M0 166h640M0 240h640M0 314h640M0 388h640M0 462h640" stroke="#b22234" stroke-width="37"/><rect width="270" height="258" fill="#3c3b6e"/><circle cx="65" cy="65" r="14" fill="#fff"/><circle cx="135" cy="65" r="14" fill="#fff"/><circle cx="205" cy="65" r="14" fill="#fff"/><circle cx="100" cy="129" r="14" fill="#fff"/><circle cx="170" cy="129" r="14" fill="#fff"/><circle cx="65" cy="193" r="14" fill="#fff"/><circle cx="135" cy="193" r="14" fill="#fff"/><circle cx="205" cy="193" r="14" fill="#fff"/>',
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    dialCode: '+966',
    svgInner: '<rect width="640" height="480" fill="#006c35"/><rect x="140" y="180" width="360" height="44" rx="12" fill="#ffffff"/><rect x="170" y="270" width="300" height="22" rx="8" fill="#ffffff"/>',
  },
  {
    code: 'QA',
    name: 'Qatar',
    dialCode: '+974',
    svgInner: '<rect width="640" height="480" fill="#8d1b3d"/><polygon points="0,0 200,0 240,40 200,80 240,120 200,160 240,200 200,240 240,280 200,320 240,360 200,400 240,440 200,480 0,480" fill="#ffffff"/>',
  },
  {
    code: 'BH',
    name: 'Bahrain',
    dialCode: '+973',
    svgInner: '<rect width="640" height="480" fill="#ce1126"/><polygon points="0,0 180,0 250,48 180,96 250,144 180,192 250,240 180,288 250,336 180,384 250,432 180,480 0,480" fill="#ffffff"/>',
  },
  {
    code: 'KW',
    name: 'Kuwait',
    dialCode: '+965',
    svgInner: '<rect width="640" height="160" fill="#007a3d"/><rect y="160" width="640" height="160" fill="#ffffff"/><rect y="320" width="640" height="160" fill="#ce1126"/><polygon points="0,0 170,160 170,320 0,480" fill="#000000"/>',
  },
  {
    code: 'OM',
    name: 'Oman',
    dialCode: '+968',
    svgInner: '<rect width="640" height="160" fill="#ffffff"/><rect y="160" width="640" height="160" fill="#db161b"/><rect y="320" width="640" height="160" fill="#008000"/><rect width="180" height="480" fill="#db161b"/>',
  },
  {
    code: 'FR',
    name: 'France',
    dialCode: '+33',
    svgInner: '<rect width="214" height="480" fill="#002395"/><rect x="214" width="212" height="480" fill="#ffffff"/><rect x="426" width="214" height="480" fill="#ed2939"/>',
  },
  {
    code: 'DE',
    name: 'Germany',
    dialCode: '+49',
    svgInner: '<rect width="640" height="160" fill="#000000"/><rect y="160" width="640" height="160" fill="#dd0000"/><rect y="320" width="640" height="160" fill="#ffce00"/>',
  },
  {
    code: 'SG',
    name: 'Singapore',
    dialCode: '+65',
    svgInner: '<rect width="640" height="240" fill="#ef3340"/><rect y="240" width="640" height="240" fill="#ffffff"/><circle cx="155" cy="120" r="68" fill="#ffffff"/><circle cx="182" cy="120" r="62" fill="#ef3340"/>',
  },
  {
    code: 'JP',
    name: 'Japan',
    dialCode: '+81',
    svgInner: '<rect width="640" height="480" fill="#ffffff"/><circle cx="320" cy="240" r="126" fill="#bc002d"/>',
  },
  {
    code: 'CH',
    name: 'Switzerland',
    dialCode: '+41',
    svgInner: '<rect width="640" height="480" fill="#da291c"/><rect x="275" y="100" width="90" height="280" fill="#ffffff"/><rect x="180" y="195" width="280" height="90" fill="#ffffff"/>',
  },
  {
    code: 'NL',
    name: 'Netherlands',
    dialCode: '+31',
    svgInner: '<rect width="640" height="160" fill="#ae1c28"/><rect y="160" width="640" height="160" fill="#ffffff"/><rect y="320" width="640" height="160" fill="#21468b"/>',
  },
  {
    code: 'AU',
    name: 'Australia',
    dialCode: '+61',
    svgInner: '<rect width="640" height="480" fill="#00008b"/><path d="M0 0h320v240H0Z" fill="#012169"/><path d="M160 0v240M0 120h320" stroke="#fff" stroke-width="50"/><path d="M160 0v240M0 120h320" stroke="#c8102e" stroke-width="30"/><circle cx="480" cy="140" r="22" fill="#fff"/><circle cx="520" cy="250" r="18" fill="#fff"/><circle cx="440" cy="340" r="22" fill="#fff"/>',
  },
  {
    code: 'CA',
    name: 'Canada',
    dialCode: '+1',
    svgInner: '<rect width="160" height="480" fill="#ff0000"/><rect x="160" width="320" height="480" fill="#ffffff"/><rect x="480" width="160" height="480" fill="#ff0000"/><polygon points="320,115 352,205 420,190 368,255 390,320 320,285 250,320 272,255 220,190 288,205" fill="#ff0000"/>',
  },
  {
    code: 'EG',
    name: 'Egypt',
    dialCode: '+20',
    svgInner: '<rect width="640" height="160" fill="#ce1126"/><rect y="160" width="640" height="160" fill="#ffffff"/><rect y="320" width="640" height="160" fill="#000000"/><circle cx="320" cy="240" r="38" fill="#c09300"/>',
  },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function lookupCountry(code: string | undefined): CountrySpec | null {
  if (!code) return null;
  return BY_CODE.get(code.trim().toUpperCase()) ?? null;
}

export function formatPhoneE164(countryCode: string, nationalInput: string): string {
  const c = lookupCountry(countryCode) ?? COUNTRIES[0]!;
  const digits = foldLocalizedDigits(nationalInput).replace(/\D/g, '').replace(/^0+/, '');
  return digits ? `${c.dialCode}${digits}` : '';
}

export function splitPhoneE164(e164: string): { countryCode: string; national: string } {
  const clean = foldLocalizedDigits(e164).trim();
  const sorted = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length);
  for (const c of sorted) {
    if (clean.startsWith(c.dialCode)) {
      return { countryCode: c.code, national: clean.slice(c.dialCode.length).replace(/\D/g, '') };
    }
  }
  return { countryCode: 'AE', national: clean.replace(/\D/g, '') };
}
