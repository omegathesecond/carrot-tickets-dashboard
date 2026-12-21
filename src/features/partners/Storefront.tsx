import { type CSSProperties } from 'react';
import { ArrowUpRight, Globe2, MapPin, Ticket } from 'lucide-react';
import {
  languages,
  contrast,
  type Language,
  type Design,
  type Listing,
} from './site';
import './storefront.css';

type Props = {
  design: Design;
  events: Listing[];
  language: Language;
  onLanguage: (l: Language) => void;
  path?: string;
};
export function Storefront({
  design: d,
  events,
  language,
  onLanguage,
  path,
}: Props) {
  const copy =
    d.translations.find((t) => t.language === language) ?? d.translations[0];
  const [, upcoming, tickets, from, free, sold, empty, powered, languageLabel] =
    languages[copy.language];
  const locale = copy.language + '-' + d.country;
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: d.zone,
  });
  const country = new Intl.DisplayNames([locale], { type: 'region' }).of(
    d.country,
  );
  const style = {
    '--ps-accent': d.accent,
    '--ps-ink': contrast(d.accent),
  } as CSSProperties;
  return (
    <div
      className={'ps-site ps-' + d.template}
      lang={copy.language}
      dir={copy.language === 'ar' ? 'rtl' : 'ltr'}
      style={style}
    >
      <div className="ps-wrap">
        <header>
          <div>
            {d.logo ? (
              <img src={d.logo} alt="" />
            ) : (
              <span className="ps-symbol">
                <Ticket size={23} />
              </span>
            )}
            <strong>{d.brand}</strong>
          </div>
          {d.translations.length > 1 && (
            <label>
              <Globe2 size={16} />
              <select
                aria-label={languageLabel}
                value={copy.language}
                onChange={(e) => onLanguage(e.target.value as Language)}
              >
                {d.translations.map((t) => (
                  <option key={t.language} value={t.language}>
                    {languages[t.language][0]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </header>
        <section className={'ps-hero' + (d.cover ? ' ps-photo' : '')}>
          {d.cover ? (
            <img alt="" src={d.cover} />
          ) : (
            <div aria-hidden="true" className="ps-orbit">
              {Array.from({ length: 16 }, (_, i) => (
                <i key={i} style={{ transform: 'rotate(' + i * 8 + 'deg)' }} />
              ))}
            </div>
          )}
          <div className="ps-heading">
            <span>{country}</span>
            <h1>{copy.headline}</h1>
            {copy.intro && <p>{copy.intro}</p>}
          </div>
        </section>
        <div className="ps-section">
          <h2>{upcoming}</h2>
          <small dir="ltr">{d.zone.replaceAll('_', ' ')}</small>
        </div>
        {!events.length && <p className="ps-empty">{empty}</p>}
        <div className="ps-cards">
          {events.map((event, index) => {
            const note = copy.notes.find((n) => n.eventId === event.id)?.text;
            const amount =
              event.minimum === null
                ? ''
                : event.minimum === 0
                  ? free
                  : from +
                    ' ' +
                    new Intl.NumberFormat(locale, {
                      style: 'currency',
                      currency: event.currency,
                      currencyDisplay: 'code',
                      maximumFractionDigits: 2,
                      minimumFractionDigits: 0,
                    }).format(event.minimum);
            return (
              <article key={event.id}>
                <div className="ps-art">
                  {event.poster ? (
                    <img
                      src={event.poster}
                      alt=""
                      loading={index > 1 ? 'lazy' : 'eager'}
                    />
                  ) : (
                    <>
                      <Ticket size={65} strokeWidth={1.3} />
                      <b>{String(index + 1).padStart(2, '0')}</b>
                    </>
                  )}
                </div>
                <div className="ps-detail">
                  <time dateTime={event.start}>
                    {date.format(new Date(event.start))}
                  </time>
                  <h3 dir="auto">{event.name}</h3>
                  <div className="ps-location">
                    <MapPin size={15} />
                    <bdi>{event.venue}</bdi>
                  </div>
                  {note && <p>{note}</p>}
                  <div className="ps-bottom">
                    <strong>{event.soldOut ? sold : amount}</strong>
                    <a
                      href={
                        path !== undefined
                          ? path + '/go/' + event.id
                          : undefined
                      }
                      aria-disabled={path === undefined}
                    >
                      {tickets}
                      <ArrowUpRight size={16} />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <footer>
          {powered} <strong>Carrot Tickets</strong>
        </footer>
      </div>
    </div>
  );
}
