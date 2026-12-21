import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Storefront } from '../src/features/partners/Storefront';
import {
  chooseLanguage,
  type Design,
  type Listing,
  type Language,
} from '../src/features/partners/site';
const root = createRoot(document.getElementById('root')!);
const path = location.pathname.replace(/\/$/, '');
function Page({ design, events }: { design: Design; events: Listing[] }) {
  const [language, set] = useState(() =>
    chooseLanguage(
      design.translations,
      [...navigator.languages],
      new URLSearchParams(location.search).get('lang'),
    ),
  );
  function switchTo(l: Language) {
    const url = new URL(location.href);
    url.searchParams.set('lang', l);
    history.replaceState(null, '', url);
    set(l);
  }
  return (
    <Storefront {...{ design, events, language, path }} onLanguage={switchTo} />
  );
}
async function start() {
  root.render(
    <div className="notice" role="status">
      Loading events…
    </div>,
  );
  const response = await fetch(path + '/site.json');
  if (!response.ok)
    throw new Error(
      response.status === 404
        ? 'This site is unavailable.'
        : 'Could not load events. Please retry.',
    );
  const { data } = await response.json();
  document.title = data.design.brand;
  root.render(<Page {...data} />);
}
start().catch((error) =>
  root.render(
    <section className="notice" role="alert">
      <h1>{error.message}</h1>
      <a href={location.href}>Try again</a>
    </section>,
  ),
);
