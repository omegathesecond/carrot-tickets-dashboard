import { useState, Fragment, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  MapPin,
  Ticket,
  Search,
  Share2,
  Mail,
  Instagram,
  MessageCircle,
  CalendarDays,
} from 'lucide-react';
import { languages, contrast, type Design, type Listing } from './site';
import { blocks } from './themes';
import './storefront.css';

type Props = { design: Design; events: Listing[]; path?: string };
export function Storefront({ design: d, events, path }: Props) {
  const copy = d.translations[0];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [order, setOrder] = useState('');
  const [feedback, setFeedback] = useState('');
  const [, upcoming, tickets, from, free, sold, empty, powered] =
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
  const available = events.filter((e) => !d.hideSoldOut || !e.soldOut);
  const categories = [...new Set(available.map((e) => e.category))];
  const search = d.showSearch !== false && available.length > 1;
  const visible = search
    ? available.filter(
        (e) =>
          (!categories.includes(category) || category === e.category) &&
          [e.name, d.showVenue === false ? '' : e.venue, e.category]
            .join(' ')
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()),
      )
    : available;
  if (search && order === 'soon')
    visible.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const live = path !== undefined;
  const heading = copy.headline || (!live ? 'Your headline' : '');
  async function share() {
    setFeedback('');
    try {
      if (navigator.share)
        await navigator.share({ title: d.brand, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        setFeedback('Link copied');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        setFeedback('Could not share. Copy the address from your browser.');
    }
  }
  const hero = (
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
        {d.showCountry !== false && <span>{country}</span>}
        <h1>{heading}</h1>
        {copy.intro && <p>{copy.intro}</p>}
      </div>
    </section>
  );
  const eventList = (
    <section>
      <div className="ps-section">
        <h2>{upcoming}</h2>
        {d.showTimezone !== false && (
          <small dir="ltr">{d.zone.replaceAll('_', ' ')}</small>
        )}
      </div>
      {search && (
        <div className="ps-search">
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label="Search events"
              placeholder={
                d.showVenue === false
                  ? 'Search events'
                  : 'Search events or venues'
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {categories.length > 1 && (
            <select
              aria-label="Category"
              value={categories.includes(category) ? category : ''}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c.replaceAll('-', ' ')}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Sort events"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          >
            <option value="">Featured first</option>
            <option value="soon">Soonest first</option>
          </select>
        </div>
      )}
      {!visible.length && (
        <p className="ps-empty" role="status">
          {available.length ? (
            <button
              onClick={() => {
                setQuery('');
                setCategory('');
              }}
            >
              No matches · Clear filters
            </button>
          ) : (
            empty
          )}
        </p>
      )}
      <div className="ps-cards">
        {visible.map((event, index) => {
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
          const start = new Date(event.start);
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
                    <div className="ps-graphic" aria-hidden="true">
                      {Array.from({ length: 12 }, (_, i) => (
                        <i
                          key={i}
                          style={{ transform: 'rotate(' + i * 15 + 'deg)' }}
                        />
                      ))}
                    </div>
                    <div className="ps-date" aria-hidden="true">
                      <b>
                        {new Intl.DateTimeFormat(locale, {
                          timeZone: d.zone,
                          day: '2-digit',
                        }).format(start)}
                      </b>
                      {new Intl.DateTimeFormat(locale, {
                        timeZone: d.zone,
                        month: 'short',
                      }).format(start)}
                    </div>
                  </>
                )}
              </div>
              <div className="ps-detail">
                <time dateTime={event.start}>
                  <CalendarDays size={15} />
                  {date.format(start)}
                </time>
                <h3 dir="auto">{event.name}</h3>
                {d.showVenue !== false && (
                  <div className="ps-location">
                    <MapPin size={15} />
                    <bdi>{event.venue}</bdi>
                  </div>
                )}
                {note && <p>{note}</p>}
                <div className="ps-bottom">
                  <strong>
                    {event.soldOut
                      ? sold
                      : d.showPrices !== false
                        ? amount
                        : ''}
                  </strong>
                  <a
                    href={live ? path + '/go/' + event.id : undefined}
                    aria-disabled={!live}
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
    </section>
  );
  const faq = copy.faq?.length ? (
    <section className="ps-faq">
      <h2>Common questions</h2>
      {copy.faq.map((entry, i) => (
        <details key={i}>
          <summary>{entry.question}</summary>
          <p>{entry.answer}</p>
        </details>
      ))}
    </section>
  ) : null;
  const contact =
    d.email || d.whatsapp || d.instagram ? (
      <section className="ps-contact">
        {d.email && (
          <a href={live ? 'mailto:' + d.email : undefined}>
            <Mail size={16} />
            Email
          </a>
        )}
        {d.whatsapp && (
          <a href={live ? 'https://wa.me/' + d.whatsapp : undefined}>
            <MessageCircle size={16} />
            WhatsApp
          </a>
        )}
        {d.instagram && (
          <a
            href={
              live
                ? 'https://www.instagram.com/' + d.instagram + '/'
                : undefined
            }
          >
            <Instagram size={16} />
            Instagram
          </a>
        )}
      </section>
    ) : null;
  const content = { hero, events: eventList, faq, contact };
  return (
    <div
      className={'ps-site ps-' + d.template}
      lang={copy.language}
      dir={copy.language === 'ar' ? 'rtl' : 'ltr'}
      style={style}
      data-font={d.font}
      data-bg={d.background}
      data-corners={d.corners}
      data-layout={d.layout}
    >
      {copy.banner && <div className="ps-banner">{copy.banner}</div>}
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
            <strong>{d.brand || 'Your brand'}</strong>
          </div>
          <button className="ps-share" disabled={!live} onClick={share}>
            <Share2 size={16} />
            Share
          </button>
        </header>
        {feedback && <p role="status">{feedback}</p>}
        {(d.sections ?? blocks).map((key) => (
          <Fragment key={key}>{content[key]}</Fragment>
        ))}
        <footer>
          {powered} <strong>Carrot Tickets</strong>
        </footer>
      </div>
    </div>
  );
}
