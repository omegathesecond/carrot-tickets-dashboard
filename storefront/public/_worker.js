const root = 'carrot-partners-dev.pages.dev';
const api =
  'https://carrot-tickets-api-dev-y5bs5km2gq-ew.a.run.app/api/public/partner-site';
const dashboard = 'https://dev-manage.carrottickets.com';
const headers = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy':
    "default-src 'self'; img-src https:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const error = (message, status) => new Response(message, { status, headers });
export default {
  async fetch(request, env) {
    if (!['GET', 'HEAD'].includes(request.method))
      return error('Method not allowed', 405);
    const url = new URL(request.url);
    if (url.pathname.startsWith('/assets/')) return env.ASSETS.fetch(request);
    if (url.hostname === root && url.pathname === '/')
      return Response.redirect(dashboard + '/partners', 302);
    const route = url.pathname.match(
      /^(?:\/p\/([a-z][a-z0-9-]{1,38}[a-z0-9]))?(?:\/(site\.json|go\/([a-f0-9]{24})))?\/?$/,
    );
    if (!route || Boolean(route[1]) !== (url.hostname === root))
      return error('Site not found', 404);
    const query = new URLSearchParams({ host: url.hostname });
    if (route[1]) query.set('slug', route[1]);
    const click = route[3];
    try {
      const response = await fetch(
        api + (click ? '/go/' + click : '') + '?' + query,
        { redirect: 'manual' },
      );
      if (response.status >= 300 && response.status < 400)
        throw Error('Unexpected upstream redirect');
      if (!response.ok)
        return error(
          response.status === 404
            ? 'This site or event is unavailable.'
            : 'Unable to load events.',
          response.status,
        );
      if (route[2] === 'site.json')
        return new Response(response.body, {
          headers: { ...headers, 'content-type': 'application/json' },
        });
      const { data } = await response.json();
      if (!click) {
        const page = await env.ASSETS.fetch(new URL('/', url));
        if (!page.ok) throw Error('Missing storefront shell');
        const { design } = data;
        const copy = design.translations[0];
        const escape = (value) =>
          value
            .replaceAll('&', '&amp;')
            .replaceAll('"', '&quot;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');
        const title = escape(design.brand + ' · ' + copy.headline);
        const description = escape(copy.intro || copy.headline);
        const image =
          design.cover ||
          design.logo ||
          data.events.find((e) => e.poster)?.poster;
        const meta =
          '<title>' +
          title +
          '</title><meta property="og:title" content="' +
          title +
          '"><meta name="description" content="' +
          description +
          '"><meta property="og:description" content="' +
          description +
          '">' +
          (image
            ? '<meta property="og:image" content="' + escape(image) + '">'
            : '');
        // Inert JSON, escaped before insertion to prevent closing the script tag.
        const payload =
          '<script type="application/json" id="site-data">' +
          JSON.stringify(data).replaceAll('<', '\\u003c') +
          '</script>';
        const html = (await page.text())
          .replace(/<title>.*?<\/title>/, () => meta)
          .replace('</head>', () => payload + '</head>');
        return new Response(html, {
          headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      const target = new URL(data.url);
      if (
        target.origin !== 'https://dev.carrottickets.com' ||
        target.pathname !== '/event/' + click
      )
        throw Error('Unexpected checkout destination');
      return new Response(null, {
        status: 302,
        headers: { ...headers, Location: target.href },
      });
    } catch (errorDetail) {
      console.error('Partner upstream failure', errorDetail.message);
      return error('Unable to reach Carrot Tickets. Please retry.', 502);
    }
  },
};
