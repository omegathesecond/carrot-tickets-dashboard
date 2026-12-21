import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Storefront } from '../Storefront';
import {
  selectEvents,
  chooseLanguage,
  languages,
  contrast,
  type Design,
  type Language,
} from '../site';
const translations = Object.keys(languages).map((language) => ({
  language: language as Language,
  headline: 'Hello',
  intro: '<strong>My picks</strong>',
  notes: [{ eventId: 'a', text: 'Test' }],
}));
const design: Design = {
  brand: 'Example',
  template: 'poster',
  accent: '#882200',
  cover: '',
  logo: '',
  country: 'SZ',
  zone: 'Africa/Mbabane',
  eventIds: ['a', 'b'],
  translations,
};
const events = [
  {
    id: 'a',
    name: 'Concert',
    start: '2026-12-25T08:00:00Z',
    poster: null,
    minimum: 25,
    currency: 'ZAR',
    category: 'Music',
    venue: 'Hall',
    soldOut: false,
  },
];
describe('partner previews', () => {
  it('respects explicit choice, browser locale, then configured default', () => {
    expect(chooseLanguage(translations, ['pt-MZ'], 'fr')).toBe('fr');
    expect(chooseLanguage(translations, ['zh', 'pt-MZ'])).toBe('pt');
    expect(chooseLanguage(translations, ['de'])).toBe('en');
  });
  it('clears removed notes across languages', () =>
    expect(
      selectEvents(design, ['b']).translations.every((t) => !t.notes.length),
    ).toBe(true));
  it('uses readable text on light and dark accents', () => {
    expect(contrast('#ffffff')).toBe('#000');
    expect(contrast('#010101')).toBe('#fff');
  });
  it.each(translations)(
    'renders $language safely with the original currency',
    ({ language }) => {
      const html = renderToStaticMarkup(
        <Storefront {...{ design, events, language }} onLanguage={() => {}} />,
      );
      expect(html).toContain('ZAR');
      expect(html).toContain(languages[language][2]);
      expect(html).toContain('&lt;strong&gt;');
      expect(html).not.toContain('href=');
      expect(html).toContain(language === 'ar' ? 'dir="rtl"' : 'dir="ltr"');
    },
  );
});
