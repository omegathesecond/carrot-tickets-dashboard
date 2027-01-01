import { useState } from 'react';
import { Monitor, Smartphone, ArrowUpRight } from 'lucide-react';
import { Storefront } from '../src/features/partners/Storefront';
import { themes, themeSettings } from '../src/features/partners/themes';
import type { Design, Listing } from '../src/features/partners/site';
import './gallery.css';

// Explicit sample content is used only for the theme chooser. No checkout links.
const events: Listing[] = [
  [
    'Sunset Jazz on the Terrace',
    'The Roof Garden',
    'nightlife',
    '2027-03-05T16:00Z',
    120,
  ],
  ['Saturday Coffee Run', 'Riverside Park', 'sports', '2027-03-06T05:00Z', 0],
  [
    'Clay & Coffee Workshop',
    'The Corner Studio',
    'education',
    '2027-03-06T08:00Z',
    180,
  ],
  [
    'Sunday Food Market',
    'Old Station Square',
    'food-hospitality',
    '2027-03-07T10:00Z',
    50,
  ],
].map(([name, venue, category, start, minimum], index) => ({
  id: String(index),
  name: String(name),
  venue: String(venue),
  category: String(category),
  start: String(start),
  minimum: Number(minimum),
  currency: 'SZL',
  soldOut: false,
  poster: null,
}));
const sample: Design = {
  brand: 'The Weekend Club',
  logo: '',
  cover: '',
  country: 'SZ',
  zone: 'Africa/Mbabane',
  ...themeSettings(themes[0]),
  eventIds: events.map((e) => e.id),
  translations: [
    {
      language: 'en',
      headline: 'Make a day of it.',
      intro:
        'Pick a morning run, a market stroll or a rooftop set. Four ways to spend a weekend with friends.',
      notes: [],
      banner: 'Sample site · Tickets disabled',
    },
  ],
};
export function Gallery({ builder }: { builder: string }) {
  const [index, set] = useState(() =>
    Math.max(
      0,
      themes.findIndex(([id]) => id === location.hash.slice(1)),
    ),
  );
  const [phone, size] = useState(false);
  const [accent, color] = useState('');
  const theme = themes[index];
  const current = {
    ...sample,
    ...themeSettings(theme),
    accent: accent || theme[4],
  };
  function choose(i: number) {
    set(i);
    color('');
    history.replaceState(null, '', '#' + themes[i][0]);
    document.querySelector('.pg-view')!.scrollTop = 0;
  }
  return (
    <div className="pg">
      <aside>
        <div className="pg-brand">Carrot Tickets</div>
        <h1>Partner themes</h1>
        <div className="pg-options">
          {themes.map(([key, name, caption, bg, ink], i) => (
            <button
              key={key}
              aria-pressed={i === index}
              onClick={() => choose(i)}
            >
              <i
                style={{
                  background:
                    'linear-gradient(135deg,' + bg + ' 52%,' + ink + ' 52%)',
                }}
              />
              <span>
                {name}
                <small>{caption}</small>
              </span>
            </button>
          ))}
        </div>
      </aside>
      <div className="pg-stage">
        <div className="pg-controls">
          <strong>
            {theme[1]} · {index + 1}/{themes.length}
          </strong>
          <label>
            Accent
            <input
              type="color"
              value={current.accent}
              onChange={(e) => color(e.target.value)}
            />
          </label>
          <button
            aria-label="Desktop preview"
            aria-pressed={!phone}
            onClick={() => size(false)}
          >
            <Monitor size={17} />
          </button>
          <button
            aria-label="Phone preview"
            aria-pressed={phone}
            onClick={() => size(true)}
          >
            <Smartphone size={17} />
          </button>
          <a href={builder}>
            Open site builder <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="pg-view">
          <div
            style={{
              width: phone ? 'min(390px,100%)' : '100%',
              margin: '0 auto',
            }}
          >
            <Storefront design={current} events={events} />
          </div>
        </div>
      </div>
    </div>
  );
}
