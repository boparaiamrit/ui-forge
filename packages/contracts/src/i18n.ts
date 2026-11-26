/**
 * L0 — 4-Locale Lazy i18n Loader (EN / AR / HI / FR), RTL Direction & Workspace Timezone
 */

export type LocaleCode = 'en' | 'ar' | 'hi' | 'fr';

export const SUPPORTED_LOCALES: readonly { code: LocaleCode; label: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'EN', dir: 'ltr' },
  { code: 'ar', label: 'AR (RTL)', dir: 'rtl' },
  { code: 'hi', label: 'HI (हिन्दी)', dir: 'ltr' },
  { code: 'fr', label: 'FR', dir: 'ltr' },
] as const;

export function dirForLocale(locale: LocaleCode): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

const CATALOGUE_CACHE = new Map<LocaleCode, Record<string, string>>();

const LAZY_CATALOGUES: Record<LocaleCode, () => Promise<Record<string, string>>> = {
  en: async () => ({}),
  ar: async () => ({
    'Executive Risk Dashboard': 'لوحة المخاطر التنفيذية',
    'Phishing Campaigns': 'حملات التصيد المحاكى',
    'Recipients Directory': 'دليل المستلمين',
    'Campaign Detail': 'تفاصيل الحملة',
    'Wizard & Email Studio': 'المعالج واستوديو البريد',
    'Operations': 'العمليات',
    'Analytics': 'التحليلات',
    'Create Campaign': 'إنشاء حملة',
    'Add Recipient': 'إضافة مستلم',
    'Simulate Crash': 'محاكاة عطل',
    'Retry Widget': 'إعادة المحاولة',
    'Reset Filters': 'إعادة ضبط الفلاتر',
    'Export CSV': 'تصدير CSV',
    'Save': 'حفظ',
    'Cancel': 'إلغاء',
  }),
  hi: async () => ({
    'Executive Risk Dashboard': 'कार्यकारी जोखिम डैशबोर्ड',
    'Phishing Campaigns': 'फ़िशिंग अभियान',
    'Recipients Directory': 'प्राप्तकर्ता निर्देशिका',
    'Campaign Detail': 'अभियान विवरण',
    'Wizard & Email Studio': 'विज़ार्ड और ईमेल स्टूडियो',
    'Operations': 'संचालन',
    'Analytics': 'विश्लेषण',
    'Create Campaign': 'अभियान बनाएँ',
    'Add Recipient': 'प्राप्तकर्ता जोड़ें',
    'Export CSV': 'CSV निर्यात',
  }),
  fr: async () => ({
    'Executive Risk Dashboard': 'Tableau de bord des risques',
    'Phishing Campaigns': 'Campagnes de phishing',
    'Recipients Directory': 'Annuaire des destinataires',
    'Campaign Detail': 'Détail de la campagne',
    'Wizard & Email Studio': 'Assistant & Studio e-mail',
    'Operations': 'Opérations',
    'Analytics': 'Analytique',
    'Create Campaign': 'Créer une campagne',
    'Add Recipient': 'Ajouter un destinataire',
    'Export CSV': 'Exporter CSV',
  }),
};

export async function loadLocaleCatalogue(locale: LocaleCode): Promise<Record<string, string>> {
  const cached = CATALOGUE_CACHE.get(locale);
  if (cached) return cached;
  const loaded = await LAZY_CATALOGUES[locale]();
  CATALOGUE_CACHE.set(locale, loaded);
  return loaded;
}

export function translateLabel(text: string, locale: LocaleCode): string {
  if (locale === 'en') return text;
  const cat = CATALOGUE_CACHE.get(locale);
  return (cat && cat[text]) ? cat[text] : text;
}

export function formatInWorkspaceTimeZone(isoDate: string, timeZone: string, locale: LocaleCode): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const bcp47 =
    locale === 'ar' ? 'ar-AE' : locale === 'hi' ? 'hi-IN' : locale === 'fr' ? 'fr-FR' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(bcp47, {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoDate;
  }
}
