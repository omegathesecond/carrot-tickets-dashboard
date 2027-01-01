import { createRoot } from 'react-dom/client';
import { Storefront } from '../src/features/partners/Storefront';

const root = createRoot(document.getElementById('root')!);
try {
  const data = JSON.parse(document.getElementById('site-data')!.textContent!);
  document.documentElement.lang = data.design.translations[0].language;
  root.render(
    <Storefront {...data} path={location.pathname.replace(/\/$/, '')} />,
  );
} catch {
  root.render(
    <section className="notice" role="alert">
      <h1>Could not load this site.</h1>
      <a href={location.href}>Try again</a>
    </section>,
  );
}
