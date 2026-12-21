import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  Globe2,
  Palette,
  Languages,
  CalendarDays,
  X,
  ImagePlus,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { COUNTRIES } from '@/lib/countries';
import { apiClient } from '@/lib/api';
import { Storefront } from './Storefront';
import {
  languages,
  selectEvents,
  type Language,
  type Design,
  type Copy,
  type Workspace,
  type Listing,
} from './site';
import './editor.css';

const api = apiClient.partnerSite;
const tabs = [
  ['Design', Palette],
  ['Events', CalendarDays],
  ['Languages', Languages],
  ['Domains', Globe2],
] as const;
const zones = Array.from(
  new Set([
    'Africa/Mbabane',
    'Africa/Maputo',
    'Africa/Johannesburg',
    'UTC',
    ...Intl.supportedValuesOf('timeZone'),
  ]),
);
const templates = [
  ['poster', 'Poster', 'Bold & dark'],
  ['journal', 'Journal', 'Editorial'],
  ['agenda', 'Agenda', 'Compact list'],
] as const;
const blank = (language: Language): Copy => ({
  language,
  headline: '',
  intro: '',
  notes: [],
});
const initial = (brand: string): Design => ({
  brand,
  logo: '',
  cover: '',
  accent: '#ff8243',
  country: 'SZ',
  zone: 'Africa/Mbabane',
  template: 'poster',
  eventIds: [],
  translations: [blank('en')],
});
const message = (e: unknown) =>
  e instanceof Error ? e.message : 'Request failed. Please retry.';

export default function PartnerEditor() {
  const { user } = useAuth();
  const [data, setData] = useState<Workspace>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api
      .read()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, []);
  if (error)
    return (
      <section className="p-6" role="alert">
        {error}{' '}
        <button className="underline" onClick={() => location.reload()}>
          Retry
        </button>
      </section>
    );
  if (!data)
    return (
      <p className="p-6" role="status">
        Loading partner site…
      </p>
    );
  return <Editor data={data} brand={user?.businessName ?? ''} />;
}

function Editor({ data, brand }: { data: Workspace; brand: string }) {
  const [site, setSite] = useState(data.site);
  const [draft, setDraft] = useState(site?.draft ?? initial(brand));
  const [slug, setSlug] = useState(site?.slug ?? '');
  const [domain, setDomain] = useState(site?.domain ?? '');
  const [language, setLanguage] = useState(draft.translations[0].language);
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [expanded, setExpanded] = useState(false);
  const dirty =
    !site ||
    JSON.stringify(site.draft) !== JSON.stringify(draft) ||
    domain !== site.domain;
  const changes = dirty || site?.revision !== site?.publishedRevision;
  const selected = draft.eventIds.flatMap(
    (id) => data.events.find((e) => e.id === id) ?? [],
  );
  const copy = draft.translations.find((t) => t.language === language)!;
  const update = (fields: Partial<Design>) => {
    setDraft({ ...draft, ...fields });
    setFeedback('');
    setError('');
  };
  const editCopy = (fields: Partial<Copy>) =>
    update({
      translations: draft.translations.map((t) =>
        t === copy ? { ...t, ...fields } : t,
      ),
    });
  const editNote = (id: string, text: string) =>
    editCopy({
      notes: [
        ...copy.notes.filter((n) => n.eventId !== id),
        ...(text ? [{ eventId: id, text }] : []),
      ],
    });
  async function run(action: 'save' | 'publish' | 'pause' | 'verify') {
    if (
      action === 'save' &&
      (!/^[a-z][a-z0-9-]{1,38}[a-z0-9]$/.test(slug) ||
        draft.brand.trim().length < 2)
    ) {
      setTab(0);
      setError(
        'Enter a brand name and a 3–40 character site address starting with a letter. Use lowercase letters, digits and interior hyphens.',
      );
      return;
    }
    if (
      action === 'save' &&
      site?.verified &&
      domain !== site.domain &&
      !confirm(
        'Saving will disconnect ' + site.domain + ' immediately. Continue?',
      )
    )
      return;
    if (
      action === 'pause' &&
      !confirm('Take your site offline? Your draft will stay available.')
    )
      return;
    if (
      action === 'publish' &&
      !confirm(
        'Publish this version of ' +
          draft.brand +
          ' with ' +
          selected.length +
          ' events? Anyone with the link can see it.',
      )
    )
      return;
    setBusy(action);
    setError('');
    setFeedback('');
    try {
      const result =
        action === 'save'
          ? await api.save({
              draft,
              domain,
              slug,
              revision: site?.revision ?? 0,
            })
          : await api.act(action, site!.revision);
      const updated = result.site!;
      setSite(updated);
      if (action === 'save') {
        setDraft(updated.draft);
        setSlug(updated.slug);
        setDomain(updated.domain);
      }
      setFeedback(
        {
          save: 'Draft saved. Publish when you are ready.',
          publish: 'Site published. Use Open site to check it.',
          pause: 'Your site is offline.',
          verify:
            'Domain verified. HTTPS activation is a separate hosting step.',
        }[action],
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy('');
    }
  }
  async function upload(field: 'logo' | 'cover', file: File) {
    setBusy('upload');
    setError('');
    try {
      const { url } = await api.image(file);
      if (!url.startsWith('https://'))
        throw Error('The image has no public HTTPS address. Please retry.');
      update({ [field]: url });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy('');
    }
  }
  const missing = draft.translations.find((t) => !t.headline.trim());
  const review = !selected.length
    ? 'Choose at least one event.'
    : missing
      ? 'Add a headline in ' + languages[missing.language][0] + '.'
      : dirty
        ? 'Save your changes before publishing.'
        : '';
  const preview = (
    <Storefront
      design={{
        ...draft,
        brand: draft.brand || 'Your brand',
        translations: draft.translations.map((t) => ({
          ...t,
          headline: t.headline || languages[t.language][1],
        })),
      }}
      language={language}
      events={selected}
      onLanguage={setLanguage}
    />
  );
  return (
    <div className="pe">
      <div className="pe-top">
        <div>
          <div className="pe-caption">Partner programme</div>
          <h1>Partner site</h1>
          <p>
            {site?.publishedAt
              ? changes
                ? 'Published with pending changes'
                : 'Published'
              : site
                ? 'Private draft'
                : 'Create a branded guide to events and send visitors to Carrot for tickets.'}
          </p>
        </div>
        <div className="pe-actions">
          {site?.publishedAt && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={'https://' + data.host + '/p/' + site.slug}
            >
              Open site <ExternalLink size={15} />
            </a>
          )}
          <button onClick={() => setExpanded(true)}>
            <Eye size={16} /> Preview
          </button>
          <button disabled={!!busy || !dirty} onClick={() => run('save')}>
            Save draft
          </button>
          <button
            className="pe-primary"
            disabled={!!busy || !!review || !changes}
            onClick={() => run('publish')}
          >
            {site?.publishedAt ? 'Publish changes' : 'Publish'}
          </button>
        </div>
      </div>
      {site && (
        <div className="pe-summary">
          <span>
            <b>{site.views}</b> site views
          </span>
          <span>
            <b>{site.clicks}</b> event clicks
          </span>
          <span>
            <b>{selected.length}</b> events
          </span>
          {site.publishedAt && (
            <button disabled={!!busy} onClick={() => run('pause')}>
              Unpublish
            </button>
          )}
        </div>
      )}
      {error && (
        <div className="pe-error" role="alert">
          {error}
        </div>
      )}
      <p className="pe-status" role="status">
        {busy ? 'Working…' : feedback || review}
      </p>
      <div className="pe-layout">
        <fieldset disabled={!!busy} className="pe-panel">
          <nav>
            {tabs.map(([name, Icon], i) => (
              <button
                key={name}
                aria-pressed={i === tab}
                onClick={() => setTab(i)}
              >
                <Icon size={18} />
                {name}
              </button>
            ))}
          </nav>
          <div className="pe-fields">
            {tab === 0 && (
              <>
                <h2>Brand & style</h2>
                <label>
                  Site name
                  <input
                    value={draft.brand}
                    maxLength={70}
                    onChange={(e) => update({ brand: e.target.value })}
                  />
                </label>
                <label>
                  Site address
                  <input
                    disabled={!!site}
                    placeholder="your-brand"
                    value={slug}
                    onChange={(e) =>
                      setSlug(e.target.value.toLowerCase().trim())
                    }
                  />
                </label>
                <p>
                  {data.prefix}
                  {slug || 'your-brand'}.carrottickets.com
                  <br />
                  Your site address is reserved on first save. See Domains for
                  activation.
                </p>
                <label>
                  Headline · {languages[language][0]}
                  <input
                    dir="auto"
                    value={copy.headline}
                    placeholder="What’s on this weekend?"
                    maxLength={100}
                    onChange={(e) => editCopy({ headline: e.target.value })}
                  />
                </label>
                <label>
                  Introduction
                  <textarea
                    dir="auto"
                    rows={3}
                    maxLength={420}
                    value={copy.intro}
                    onChange={(e) => editCopy({ intro: e.target.value })}
                  />
                </label>
                <h3>Template</h3>
                <div className="pe-choice">
                  {templates.map(([key, title, caption]) => (
                    <button
                      aria-pressed={draft.template === key}
                      key={key}
                      onClick={() => update({ template: key })}
                    >
                      <strong>{title}</strong>
                      <small>{caption}</small>
                    </button>
                  ))}
                </div>
                <label>
                  Accent colour
                  <div className="pe-row">
                    <input
                      type="color"
                      value={draft.accent}
                      onChange={(e) => update({ accent: e.target.value })}
                    />
                    <code>{draft.accent}</code>
                  </div>
                </label>
                {(['logo', 'cover'] as const).map((key) => (
                  <div key={key} className="pe-row">
                    {draft[key] && <img src={draft[key]} alt={key} />}
                    <label className="pe-file">
                      <ImagePlus size={17} />
                      {draft[key] ? 'Replace ' : 'Upload '}
                      {key}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void upload(key, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {draft[key] && (
                      <button
                        aria-label={'Remove ' + key}
                        onClick={() => update({ [key]: '' })}
                      >
                        <X size={17} />
                      </button>
                    )}
                  </div>
                ))}
                <p>
                  PNG, JPG or WebP up to 5 MB. A wide photograph works best for
                  the cover.
                </p>
                <button onClick={() => setTab(1)}>Choose events →</button>
              </>
            )}
            {tab === 1 && (
              <EventChooser
                events={data.events}
                ids={draft.eventIds}
                change={(ids) => setDraft(selectEvents(draft, ids))}
              />
            )}
            {tab === 2 && (
              <>
                <h2>Localisation</h2>
                <label>
                  Audience country
                  <select
                    value={draft.country}
                    onChange={(e) => update({ country: e.target.value })}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.iso2} value={c.iso2}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Time zone
                  <select
                    value={draft.zone}
                    onChange={(e) => update({ zone: e.target.value })}
                  >
                    {zones.map((z) => (
                      <option key={z}>{z}</option>
                    ))}
                  </select>
                </label>
                <p>
                  Dates use this time zone. Prices keep the event’s original
                  currency.
                </p>
                <h3>Languages</h3>
                <p>
                  Visitors see a matching browser language or your default.
                  Write your own translated copy below. Event names and checkout
                  stay with Carrot.
                </p>
                <div className="pe-row">
                  {draft.translations.map((t, i) => (
                    <button
                      key={t.language}
                      aria-pressed={t === copy}
                      onClick={() => setLanguage(t.language)}
                    >
                      {languages[t.language][0]}
                      {!i && ' · default'}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Add language"
                  value=""
                  onChange={(e) => {
                    const l = e.target.value as Language;
                    update({ translations: [...draft.translations, blank(l)] });
                    setLanguage(l);
                  }}
                >
                  <option value="" disabled>
                    Add language…
                  </option>
                  {Object.keys(languages)
                    .filter(
                      (l) => !draft.translations.some((t) => t.language === l),
                    )
                    .map((l) => (
                      <option key={l} value={l}>
                        {languages[l][0]}
                      </option>
                    ))}
                </select>
                {draft.translations[0] !== copy && (
                  <div className="pe-row">
                    <button
                      onClick={() =>
                        update({
                          translations: [
                            copy,
                            ...draft.translations.filter((t) => t !== copy),
                          ],
                        })
                      }
                    >
                      Make default
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Remove this language and its copy?')) {
                          setLanguage(draft.translations[0].language);
                          update({
                            translations: draft.translations.filter(
                              (t) => t !== copy,
                            ),
                          });
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
                <h3>{languages[language][0]}</h3>
                <label>
                  Headline
                  <input
                    dir="auto"
                    value={copy.headline}
                    maxLength={100}
                    onChange={(e) => editCopy({ headline: e.target.value })}
                  />
                </label>
                <label>
                  Introduction
                  <textarea
                    dir="auto"
                    value={copy.intro}
                    maxLength={420}
                    rows={3}
                    onChange={(e) => editCopy({ intro: e.target.value })}
                  />
                </label>
                {selected.map((e) => (
                  <label key={e.id}>
                    {e.name}
                    <textarea
                      dir="auto"
                      rows={2}
                      placeholder="Optional event note"
                      maxLength={360}
                      value={
                        copy.notes.find((n) => n.eventId === e.id)?.text || ''
                      }
                      onChange={(ev) => editNote(e.id, ev.target.value)}
                    />
                  </label>
                ))}
              </>
            )}
            {tab === 3 && (
              <>
                <h2>Site addresses</h2>
                <h3>Share link</h3>
                <code>
                  https://{data.host}/p/{slug || 'your-brand'}
                </code>
                <p>Available as soon as you publish.</p>
                <h3>Carrot subdomain</h3>
                <code>
                  {site?.subdomain ??
                    data.prefix + (slug || 'your-brand') + '.carrottickets.com'}
                </code>
                <p>
                  Carrot activates DNS and HTTPS after publication. Use the
                  share link until your subdomain opens.
                </p>
                <label>
                  Your own domain
                  <input
                    placeholder="tickets.example.com"
                    value={domain}
                    onChange={(e) =>
                      setDomain(e.target.value.toLowerCase().trim())
                    }
                  />
                </label>
                <p>
                  Use a hostname you control. Save your draft to get DNS
                  instructions. Removing or replacing a verified domain
                  disconnects it on save.
                </p>
                {site?.domain && domain === site.domain && (
                  <>
                    <p>
                      Add both records at your DNS provider. Use DNS only for
                      the CNAME.
                    </p>
                    <strong>TXT · _carrot.{domain}</strong>
                    <code>{site.challenge}</code>
                    <strong>CNAME · {domain}</strong>
                    <code>{data.host}</code>
                    {site.verified ? (
                      <p>
                        Ownership verified. Carrot must finish HTTPS activation
                        before you share this address.
                      </p>
                    ) : (
                      <button onClick={() => run('verify')}>
                        Verify domain
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </fieldset>
        <div className="pe-preview">
          <div className="pe-bar">
            <span>Live preview</span>
            <span>
              {languages[language][0]} · {draft.country}
            </span>
          </div>
          {preview}
        </div>
      </div>
      {expanded && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => setExpanded(false)}
          className="pe-dialog"
        >
          <div className="pe-bar">
            Preview · Ticket links disabled
            <button onClick={() => setExpanded(false)}>
              Close <X size={16} />
            </button>
          </div>
          {preview}
        </dialog>
      )}
    </div>
  );
}
function EventChooser({
  events,
  ids,
  change,
}: {
  events: Listing[];
  ids: string[];
  change: (ids: string[]) => void;
}) {
  const [q, setQ] = useState('');
  const available = events.filter((e) =>
    [e.name, e.venue, e.category]
      .join(' ')
      .toLowerCase()
      .includes(q.toLowerCase().trim()),
  );
  function move(i: number, by: number) {
    const next = [...ids];
    next.splice(i + by, 0, ...next.splice(i, 1));
    change(next);
  }
  function remove(id: string) {
    change(ids.filter((v) => v !== id));
  }
  return (
    <>
      <h2>Promoted events · {ids.length}/60</h2>
      <p>
        Set the order below. Only published events still running or coming up
        can appear.
      </p>
      {ids.map((id, i) => {
        const e = events.find((item) => item.id === id);
        return (
          <div className="pe-event" key={id}>
            <strong>{e?.name ?? 'Unavailable · remove this event'}</strong>
            <button
              disabled={!i}
              aria-label={'Move up ' + i}
              onClick={() => move(i, -1)}
            >
              <ArrowUp size={15} />
            </button>
            <button
              disabled={i === ids.length - 1}
              aria-label={'Move down ' + i}
              onClick={() => move(i, 1)}
            >
              <ArrowDown size={15} />
            </button>
            <button aria-label={'Remove event ' + i} onClick={() => remove(id)}>
              <X size={15} />
            </button>
          </div>
        );
      })}
      <label>
        Find events
        <input
          type="search"
          placeholder="Event, venue or category"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {!available.length && <p>No matching events.</p>}
      {available.map((e) => (
        <button
          key={e.id}
          className="pe-pick"
          disabled={!ids.includes(e.id) && ids.length >= 60}
          aria-pressed={ids.includes(e.id)}
          onClick={() =>
            ids.includes(e.id) ? remove(e.id) : change([...ids, e.id])
          }
        >
          {e.poster && <img alt="" src={e.poster} />}
          <span>
            {e.name}
            <small>
              {e.venue} · {new Date(e.start).toLocaleDateString()}
            </small>
          </span>
          {ids.includes(e.id) ? <Check size={18} /> : '+'}
        </button>
      ))}
    </>
  );
}
