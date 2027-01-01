import { themes } from '../themes';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Storefront } from '../Storefront';
import {
  selectEvents,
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
        <Storefront
          events={events}
          design={{
            ...design,
            translations: translations.filter((t) => t.language === language),
          }}
        />,
      );
      expect(html).toContain('ZAR');
      expect(html).toContain(languages[language][2]);
      expect(html).toContain('&lt;strong&gt;');
      expect(html).not.toContain('href=');
      expect(html).toContain(language === 'ar' ? 'dir="rtl"' : 'dir="ltr"');
    },
  );
  it.each(themes)('shows %s in preview and live', (template) => {
    const settings = {
      ...design,
      template,
      email: 'demo@example.org',
      showPrices: false,
      sections: ['events', 'contact'] as Design['sections'],
    };
    const html = renderToStaticMarkup(
      <Storefront events={events} design={settings} path="/p/demo" />,
    );
    expect(html).toContain('ps-' + template);
    expect(html).toContain('/p/demo/go/a');
    expect(html).toContain('mailto:demo@example.org');
    expect(html).not.toContain('ZAR');
    expect(html).not.toContain('ps-hero');
    expect(
      renderToStaticMarkup(<Storefront events={events} design={settings} />),
    ).not.toContain('href=');
  });
  it('respects section order, hidden sold out events and escaped FAQs', () => {
    const html = renderToStaticMarkup(
      <Storefront
        events={[{ ...events[0], soldOut: true }]}
        design={{
          ...design,
          hideSoldOut: true,
          sections: ['faq', 'events'],
          translations: [
            {
              ...translations[0],
              faq: [
                { question: 'Directions', answer: '<script>test</script>' },
              ],
            },
          ],
        }}
        path=""
      />,
    );
    expect(html.indexOf('Directions')).toBeLessThan(
      html.indexOf('Upcoming events'),
    );
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('/go/a');
  });
});
