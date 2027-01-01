import { themes, themeSettings } from './themes';
import { ThemePanel, Sections, Availability, ShareKit } from './Builder';
import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  Globe2,
  Palette,
  Layers,
  Store,
  Monitor,
  Smartphone,
  Undo2,
  Redo2,
  CalendarDays,
  X,
  ImagePlus,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { COUNTRIES } from '@/lib/countries';
import { apiClient } from '@/lib/api';
import { Storefront } from './Storefront';
import {
  type Site,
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
  ['Brand', Store],
  ['Themes', Palette],
  ['Sections', Layers],
  ['Events', CalendarDays],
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
  const [mobile, setMobile] = useState(false);
  const [past, setPast] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [hosts, setHosts] = useState<Record<string, boolean>>({});
  const publishedUrl = site?.publishedAt
    ? 'https://' +
      (site.verified && hosts[site.domain]
        ? site.domain
        : hosts[site.subdomain]
          ? site.subdomain
          : data.host + '/p/' + site.slug)
    : '';
  async function activate(target: Site, kind: 'platform' | 'custom') {
    const host = kind === 'platform' ? target.subdomain : target.domain;
    setHosts((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([name]) => name !== host),
      ),
    );
    const result = await api.connect(kind, target.revision);
    setHosts((prev) => ({ ...prev, [result.name]: result.active }));
    return result.active;
  }
  async function retry(kind: 'platform' | 'custom') {
    if (!site) return;
    setBusy('connect');
    setFeedback('');
    setError('');
    try {
      setFeedback(
        (await activate(site, kind))
          ? 'HTTPS is active.'
          : 'HTTPS is pending. Check again shortly.',
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy('');
    }
  }
  function address(host: string, kind: 'platform' | 'custom') {
    if (!site?.publishedAt) return <p>Publishes with your site.</p>;
    return (
      <div className="pe-row">
        {hosts[host] === true ? (
          <a href={'https://' + host} target="_blank" rel="noopener noreferrer">
            HTTPS active ↗
          </a>
        ) : hosts[host] === false ? (
          <span>HTTPS pending</span>
        ) : null}
        <button onClick={() => retry(kind)}>Check &amp; activate</button>
      </div>
    );
  }
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [trying, setTrying] = useState<number | null>(null);
  const closePreview = () => {
    setExpanded(false);
    setTrying(null);
  };
  const sample = trying === null ? null : themes[trying];
  const compare = (by: number) =>
    setTrying((i) => ((i ?? 0) + by + themes.length) % themes.length);
  const dirty =
    !site ||
    JSON.stringify(site.draft) !== JSON.stringify(draft) ||
    domain !== site.domain;
  const changes = dirty || site?.revision !== site?.publishedRevision;
  const selected = draft.eventIds.flatMap(
    (id) => data.events.find((e) => e.id === id) ?? [],
  );
  const copy = draft.translations[0];
  useEffect(() => {
    if (!dirty || (!site && !slug && !past.length)) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, site, slug, past.length]);
  function step(undo: boolean) {
    const stack = undo ? past : future;
    if (!stack.length) return;
    (undo ? setPast : setFuture)(stack.slice(0, -1));
    (undo ? setFuture : setPast)((items) => [...items, draft]);
    setDraft(stack.at(-1)!);
    setFeedback('');
    setError('');
  }
  const editDesign = (next: Design) => {
    setPast((items) => [...items.slice(-49), draft]);
    setFuture([]);
    setDraft(next);
    setFeedback('');
    setError('');
  };
  const update = (fields: Partial<Design>) =>
    editDesign({ ...draft, ...fields });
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
      copy.faq?.some((item) => !item.question.trim() || !item.answer.trim())
    ) {
      setTab(2);
      setError('Complete each question and answer or remove the empty entry.');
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
        if (updated.domain !== site?.domain)
          setHosts((prev) => ({
            [updated.subdomain]: prev[updated.subdomain],
          }));
      }
      if (
        action === 'publish' ||
        (action === 'verify' && updated.publishedAt)
      ) {
        setTab(4);
        const kinds: ('platform' | 'custom')[] =
          action === 'publish' ? ['platform'] : [];
        if (updated.verified) kinds.push('custom');
        const results = await Promise.allSettled(
          kinds.map((kind) => activate(updated, kind)),
        );
        const failed = results.flatMap((result, i) =>
          result.status === 'rejected'
            ? [
                (kinds[i] === 'platform' ? 'Subdomain' : 'Custom domain') +
                  ' — ' +
                  message(result.reason),
              ]
            : [],
        );
        if (failed.length) setError('Site published. ' + failed.join(' '));
        setFeedback(
          results.every((r) => r.status === 'fulfilled' && r.value)
            ? 'Site published. HTTPS active.'
            : 'Site published. Use the share link while activation finishes.',
        );
      } else {
        setFeedback(
          action === 'save'
            ? 'Draft saved. Publish when you are ready.'
            : action === 'pause'
              ? 'Your site is offline.'
              : 'Ownership verified. Publish to activate HTTPS.',
        );
      }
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
  const review =
    selected.length !== draft.eventIds.length
      ? 'Remove unavailable events in Events.'
      : !selected.length
        ? 'Choose at least one event.'
        : draft.hideSoldOut && selected.every((e) => e.soldOut)
          ? 'All events are hidden.'
          : !copy.headline.trim()
            ? 'Add a headline in Brand.'
            : dirty
              ? 'Save your changes before publishing.'
              : '';
  const preview = (design: Design) => (
    <div className={mobile ? 'pe-phone' : ''}>
      <Storefront design={design} events={selected} />
    </div>
  );
  const devices = (
    <div className="pe-row">
      {(
        [
          ['Desktop', Monitor],
          ['Phone', Smartphone],
        ] as const
      ).map(([label, Icon], i) => (
        <button
          key={label}
          aria-label={label + ' preview'}
          aria-pressed={mobile === !!i}
          onClick={() => setMobile(!!i)}
        >
          <Icon size={16} />
        </button>
      ))}
    </div>
  );
  return (
    <div className="pe">
      <div className="pe-top">
        <div>
          <div className="pe-caption">Partner programme</div>
          <h1>Site builder</h1>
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
            <a target="_blank" rel="noopener noreferrer" href={publishedUrl}>
              Open site <ExternalLink size={15} />
            </a>
          )}
          <button
            aria-label="Undo design edit"
            disabled={!!busy || !past.length}
            onClick={() => step(true)}
          >
            <Undo2 size={16} />
          </button>
          <button
            aria-label="Redo design edit"
            disabled={!!busy || !future.length}
            onClick={() => step(false)}
          >
            <Redo2 size={16} />
          </button>
          <button disabled={!!busy} onClick={() => setExpanded(true)}>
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
          {site.live && changes && (
            <button
              disabled={!!busy}
              onClick={() => {
                if (
                  confirm(
                    'Replace the editor contents with the published design? Save to keep it as your draft.',
                  )
                ) {
                  editDesign(site.live!);
                }
              }}
            >
              Restore published design
            </button>
          )}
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
                onClick={() => {
                  setTab(i);
                  if (
                    i === 4 &&
                    site?.publishedAt &&
                    hosts[site.subdomain] === undefined
                  )
                    void retry('platform');
                }}
              >
                <Icon size={18} />
                {name}
              </button>
            ))}
          </nav>
          <div className="pe-fields">
            {tab === 0 && (
              <>
                <h2>Brand & address</h2>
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
                  Your address is permanent after the first save.
                </p>
                {!site && <Availability slug={slug} />}
                <label>
                  Headline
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
                <label>
                  Announcement bar
                  <input
                    maxLength={140}
                    placeholder="Optional message at the top of your site"
                    value={copy.banner ?? ''}
                    onChange={(e) => editCopy({ banner: e.target.value })}
                  />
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
                <button onClick={() => setTab(1)}>Choose a theme →</button>
              </>
            )}
            {tab === 1 && (
              <ThemePanel
                {...{ draft, update }}
                browse={() => {
                  setTrying(
                    themes.findIndex(([key]) => key === draft.template),
                  );
                  setExpanded(true);
                }}
              />
            )}
            {tab === 2 && <Sections {...{ draft, update }} />}
            {tab === 3 && (
              <>
                <EventChooser
                  events={data.events}
                  ids={draft.eventIds}
                  change={(ids) => update(selectEvents(draft, ids))}
                />
                {selected.length > 0 && (
                  <h3>Event notes &amp; ticket clicks</h3>
                )}
                {selected.map((e) => (
                  <label key={e.id}>
                    {e.name} · {site?.eventClicks?.[e.id] ?? 0} clicks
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
            {tab === 4 && (
              <>
                <h2>Site addresses</h2>
                <h3>Share link</h3>
                <code>
                  {publishedUrl ||
                    'https://' + data.host + '/p/' + (slug || 'your-brand')}
                </code>
                {publishedUrl && site ? (
                  <ShareKit key={publishedUrl} url={publishedUrl} site={site} />
                ) : (
                  <p>Available as soon as you publish.</p>
                )}
                <h3>Carrot subdomain</h3>
                <code>
                  {site?.subdomain ??
                    data.prefix + (slug || 'your-brand') + '.carrottickets.com'}
                </code>
                {address(site?.subdomain ?? '', 'platform')}
                <p>
                  Publishing starts HTTPS setup. You can check progress or retry
                  here.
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
                    <code>{data.target}</code>
                    {site.verified ? (
                      <>
                        <p>Ownership verified</p>
                        {address(domain, 'custom')}
                      </>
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
            {devices}
          </div>
          {preview(draft)}
        </div>
      </div>
      {expanded && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={closePreview}
          className="pe-dialog"
        >
          <div className="pe-bar">
            {sample ? (
              <div className="pe-row">
                <button aria-label="Previous theme" onClick={() => compare(-1)}>
                  <ChevronLeft size={16} />
                </button>
                <span aria-live="polite">
                  {sample[1]} · {trying! + 1}/{themes.length}
                </span>
                <button aria-label="Next theme" onClick={() => compare(1)}>
                  <ChevronRight size={16} />
                </button>
                <button
                  className="pe-use"
                  onClick={() => {
                    update(themeSettings(sample));
                    closePreview();
                  }}
                >
                  Use theme
                </button>
              </div>
            ) : (
              <span>Preview · Links disabled</span>
            )}{' '}
            {devices}
            <button onClick={closePreview}>
              Close <X size={16} />
            </button>
          </div>
          {preview(sample ? { ...draft, ...themeSettings(sample) } : draft)}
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
      {ids.some((id) => !events.some((e) => e.id === id)) && (
        <button
          onClick={() =>
            change(ids.filter((id) => events.some((e) => e.id === id)))
          }
        >
          Remove all unavailable events
        </button>
      )}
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
