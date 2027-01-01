import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy as CopyIcon,
  Download,
  Eye,
  EyeOff,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toDataURL } from 'qrcode';
import { apiClient } from '@/lib/api';
import { blockNames, blocks, themes } from './themes';
import type { Design, Site } from './site';
type Props = { draft: Design; update: (changes: Partial<Design>) => void };
const options = [
  ['font', 'Type style', ['sans', 'serif', 'mono']],
  ['background', 'Background', ['light', 'dark']],
  ['corners', 'Corners', ['square', 'soft', 'round']],
  ['layout', 'Event layout', ['grid', 'list']],
] as const;
export function ThemePanel({ draft, update }: Props) {
  return (
    <>
      <div className="pe-row">
        <h2>Choose a theme</h2>
        <small>{themes.length} designs</small>
      </div>
      <div className="pe-gallery">
        {themes.map(([template, name, caption, bg, accent, layout]) => (
          <button
            key={template}
            aria-pressed={draft.template === template}
            onClick={() =>
              update({
                template,
                accent,
                font: 'theme',
                background: 'theme',
                layout: 'theme',
                corners: 'theme',
              })
            }
          >
            <div
              aria-hidden="true"
              className={'pe-swatch pe-' + layout + ' pe-' + template}
              style={{ '--bg': bg, '--color': accent } as CSSProperties}
            >
              <i />
              <i />
              <i />
              <i />
              {draft.template === template && <Check size={20} />}
            </div>
            <strong>{name}</strong>
            <small>{caption}</small>
          </button>
        ))}
      </div>
      <p>
        Choosing a theme applies its colours and layout. Your content stays in
        place.
      </p>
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
      <div className="pe-settings">
        {options.map(([key, title, values]) => (
          <label key={key}>
            {title}
            <select
              value={draft[key] ?? 'theme'}
              onChange={(e) => update({ [key]: e.target.value })}
            >
              <option value="theme">Theme default</option>
              {values.map((value) => (
                <option key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </>
  );
}
export function Sections({ draft, update }: Props) {
  const active = draft.sections ?? [...blocks];
  const list = [...active, ...blocks.filter((key) => !active.includes(key))];
  const copy = draft.translations[0];
  const faq = copy.faq ?? [];
  const questions = (next: typeof faq) =>
    update({
      translations: [{ ...copy, faq: next }, ...draft.translations.slice(1)],
    });
  function move(i: number, by: number) {
    const next = [...active];
    next.splice(i + by, 0, ...next.splice(i, 1));
    update({ sections: next });
  }
  return (
    <>
      <h2>Page sections</h2>
      <p>
        Use the arrows to change the order. Hidden sections keep your content.
      </p>
      {list.map((block, i) => {
        const label = blockNames[block],
          visible = active.includes(block);
        return (
          <div key={block} className="pe-event pe-block">
            <strong>{label}</strong>
            {visible && (
              <>
                <button
                  aria-label={'Move up ' + label}
                  disabled={!i}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  aria-label={'Move down ' + label}
                  disabled={i === active.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown size={16} />
                </button>
              </>
            )}
            {block !== 'events' ? (
              <button
                aria-label={(visible ? 'Hide ' : 'Show ') + label}
                onClick={() =>
                  update({
                    sections: visible
                      ? active.filter((k) => k !== block)
                      : [...active, block],
                  })
                }
              >
                {visible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            ) : (
              <small>Fixed</small>
            )}
          </div>
        );
      })}
      <h3>Display settings</h3>
      {(
        [
          ['showCountry', 'Country above headline'],
          ['showTimezone', 'Time zone'],
          ['showPrices', 'Ticket prices'],
          ['showVenue', 'Venue names'],
          ['showSearch', 'Search, categories & sorting'],
          ['hideSoldOut', 'Hide sold-out events'],
        ] as const
      ).map(([key, title]) => (
        <label className="pe-toggle" key={key}>
          <input
            type="checkbox"
            checked={draft[key] ?? key !== 'hideSoldOut'}
            onChange={(e) => update({ [key]: e.target.checked })}
          />
          {title}
        </label>
      ))}
      <h3>Common questions</h3>
      {faq.map((item, i) => (
        <div className="pe-question" key={i}>
          {(['question', 'answer'] as const).map((key) => (
            <label key={key}>
              {key === 'question' ? 'Question' : 'Answer'} {i + 1}
              <textarea
                rows={key === 'question' ? 1 : 3}
                value={item[key]}
                maxLength={key === 'question' ? 120 : 500}
                onChange={(e) =>
                  questions(
                    faq.map((v, j) =>
                      i === j ? { ...v, [key]: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
          ))}
          <button onClick={() => questions(faq.filter((_, j) => j !== i))}>
            Remove question
          </button>
        </div>
      ))}
      {faq.length < 6 && (
        <button
          onClick={() => questions([...faq, { question: '', answer: '' }])}
        >
          + Add a question
        </button>
      )}
      <h3>Public contact details</h3>
      <p>These links appear on your page when filled in and visible.</p>
      {(
        [
          ['email', 'Email', 'team@example.com'],
          ['whatsapp', 'WhatsApp with country code', 'Digits only'],
          ['instagram', 'Instagram username', 'Without @'],
        ] as const
      ).map(([key, title, placeholder]) => (
        <label key={key}>
          {title}
          <input
            value={draft[key] ?? ''}
            placeholder={placeholder}
            onChange={(e) => update({ [key]: e.target.value.trim() })}
          />
        </label>
      ))}
    </>
  );
}
export function Availability({ slug }: { slug: string }) {
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true;
    setStatus('');
    if (!/^[a-z][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) return;
    const timer = setTimeout(async () => {
      try {
        const result = await apiClient.partnerSite.availability(slug);
        if (active)
          setStatus(
            result.available
              ? 'Available · Reserved on first save'
              : 'This address is already reserved.',
          );
      } catch (e) {
        if (active)
          setStatus(e instanceof Error ? e.message : 'Address check failed.');
      }
    }, 450);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [slug]);
  return <p role="status">{status}</p>;
}
export function ShareKit({ url, site }: { url: string; site: Site }) {
  const [notice, setNotice] = useState('');
  async function share(qr: boolean) {
    try {
      if (qr) {
        const a = document.createElement('a');
        a.href = await toDataURL(url, { width: 1200, margin: 4 });
        a.download = site.slug + '-qr.png';
        a.click();
        setNotice('QR code ready.');
      } else {
        await navigator.clipboard.writeText(url);
        setNotice('Link copied.');
      }
    } catch {
      setNotice(
        qr
          ? 'Could not generate your QR code. Please retry.'
          : 'Could not copy. Select the link above to copy it.',
      );
    }
  }
  return (
    <div className="pe-share">
      <QRCodeSVG value={url} size={108} marginSize={4} />
      <div>
        <button onClick={() => share(false)}>
          <CopyIcon size={15} />
          Copy link
        </button>
        <button onClick={() => share(true)}>
          <Download size={15} />
          Download QR
        </button>
        <p role="status">{notice}</p>
      </div>
    </div>
  );
}
