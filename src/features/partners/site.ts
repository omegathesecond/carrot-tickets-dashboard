import type { Theme, Block } from './themes';
export const languages = {
  en: [
    'English',
    'Upcoming events',
    'View tickets',
    'From',
    'Free',
    'Sold out',
    'No upcoming events',
    'Tickets by',
    'Language',
  ],
  fr: [
    'Français',
    'Événements à venir',
    'Voir les billets',
    'Dès',
    'Gratuit',
    'Complet',
    'Aucun événement à venir',
    'Billetterie',
    'Langue',
  ],
  pt: [
    'Português',
    'Próximos eventos',
    'Ver bilhetes',
    'Desde',
    'Grátis',
    'Esgotado',
    'Sem eventos agendados',
    'Bilhetes por',
    'Idioma',
  ],
  sw: [
    'Kiswahili',
    'Matukio yajayo',
    'Angalia tiketi',
    'Kuanzia',
    'Bure',
    'Zimeuzwa zote',
    'Hakuna matukio yajayo',
    'Tiketi kupitia',
    'Lugha',
  ],
  ss: [
    'SiSwati',
    'Imicimbi letako',
    'Buka emathikithi',
    'Kusukela ku',
    'Mahhala',
    'Aphelile',
    'Kute imicimbi letako',
    'Emathikithi nge',
    'Lulwimi',
  ],
  zu: [
    'IsiZulu',
    'Imicimbi ezayo',
    'Buka amathikithi',
    'Kusukela ku',
    'Mahhala',
    'Aphelile',
    'Ayikho imicimbi ezayo',
    'Amathikithi nge',
    'Ulimi',
  ],
  es: [
    'Español',
    'Próximos eventos',
    'Ver entradas',
    'Desde',
    'Gratis',
    'Agotado',
    'Sin eventos próximos',
    'Entradas por',
    'Idioma',
  ],
  ar: [
    'العربية',
    'الفعاليات القادمة',
    'عرض التذاكر',
    'ابتداءً من',
    'مجانًا',
    'نفدت التذاكر',
    'لا توجد فعاليات قادمة',
    'التذاكر عبر',
    'اللغة',
  ],
};
export type Language = keyof typeof languages;
export type Copy = {
  language: Language;
  headline: string;
  banner?: string;
  faq?: { question: string; answer: string }[];
  intro: string;
  notes: { eventId: string; text: string }[];
};
export type Design = {
  brand: string;
  logo: string;
  cover: string;
  accent: string;
  template: Theme;
  sections?: Block[];
  font?: 'theme' | 'sans' | 'serif' | 'mono';
  background?: 'theme' | 'light' | 'dark';
  corners?: 'theme' | 'square' | 'soft' | 'round';
  layout?: 'theme' | 'grid' | 'list';
  whatsapp?: string;
  instagram?: string;
  email?: string;
  showPrices?: boolean;
  showSearch?: boolean;
  showVenue?: boolean;
  showCountry?: boolean;
  showTimezone?: boolean;
  hideSoldOut?: boolean;
  country: string;
  zone: string;
  eventIds: string[];
  translations: Copy[];
};
export type Listing = {
  id: string;
  name: string;
  venue: string;
  start: string;
  category: string;
  poster: string | null;
  minimum: number | null;
  currency: string;
  soldOut: boolean;
};
export type Site = {
  slug: string;
  draft: Design;
  live?: Design;
  eventClicks?: Record<string, number>;
  domain: string;
  subdomain: string;
  revision: number;
  publishedRevision?: number;
  publishedAt?: string;
  challenge?: string;
  verified: boolean;
  views: number;
  clicks: number;
};
export type Workspace = {
  host: string;
  target: string;
  prefix: string;
  buyer: string;
  events: Listing[];
  site: Site | null;
};
export function selectEvents(d: Design, eventIds: string[]): Design {
  return {
    ...d,
    eventIds,
    translations: d.translations.map((t) => ({
      ...t,
      notes: t.notes.filter((n) => eventIds.includes(n.eventId)),
    })),
  };
}
export function contrast(color: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff';
}
