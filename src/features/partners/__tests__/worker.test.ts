import { afterEach, expect, it, vi } from 'vitest';
import { partnerWorker } from '../../../../storefront/worker.js';
import { environments } from '../../../../storefront/environments.js';
const worker = partnerWorker(environments.development);
const root = 'https://carrot-partners-dev.pages.dev/p/weekend';
const env = {
  ASSETS: {
    fetch: async () =>
      new Response('<head><title>Partner events</title></head>'),
  },
};
const get = (url: string) => worker.fetch(new Request(url), env);
const upstream = vi.fn();
afterEach(() => {
  vi.unstubAllGlobals();
  upstream.mockReset();
});
it('inlines one public snapshot, escapes metadata and blocks script injection', async () => {
  const headline = '</script><script>bad()</script> $&';
  const data = {
    design: { brand: 'A & B', translations: [{ headline, intro: '<test>"' }] },
    events: [],
  };
  vi.stubGlobal('fetch', upstream.mockResolvedValue(Response.json({ data })));
  const html = await (await get(root)).text();
  expect(html).toContain('A &amp; B');
  expect(html).not.toContain('<script>bad');
  expect(JSON.parse(html.match(/id="site-data">(.*?)<\/script>/)![1])).toEqual(
    data,
  );
  expect(upstream).toHaveBeenCalledTimes(1);
});
it('forwards unavailable status and forbids cross-tenant paths', async () => {
  vi.stubGlobal(
    'fetch',
    upstream.mockResolvedValue(new Response('', { status: 404 })),
  );
  expect((await get(root)).status).toBe(404);
  expect(
    (await get('https://dev-p-other.carrottickets.com/p/weekend')).status,
  ).toBe(404);
  expect(upstream).toHaveBeenCalledTimes(1);
});
it('rejects checkout redirects to a different origin', async () => {
  const id = 'a'.repeat(24);
  vi.stubGlobal(
    'fetch',
    upstream.mockResolvedValue(
      Response.json({ data: { url: 'https://example.org/event/' + id } }),
    ),
  );
  expect((await get(root + '/go/' + id)).status).toBe(502);
});

it.each([environments.development, environments.production])(
  'allows only matching checkout and origin for $root',
  async (config) => {
    const id = 'a'.repeat(24),
      url = config.buyer + '/event/' + id;
    vi.stubGlobal(
      'fetch',
      upstream.mockResolvedValue(Response.json({ data: { url } })),
    );
    const response = await partnerWorker(config).fetch(
      new Request('https://' + config.root + '/p/weekend/go/' + id),
      env,
    );
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe(url);
    expect(upstream.mock.calls[0][0]).toBe(
      config.api + '/go/' + id + '?host=' + config.root + '&slug=weekend',
    );
  },
);
it('fails closed for dev ticket links on production', async () => {
  const id = 'b'.repeat(24);
  vi.stubGlobal(
    'fetch',
    upstream.mockResolvedValue(
      Response.json({
        data: { url: environments.development.buyer + '/event/' + id },
      }),
    ),
  );
  const response = await partnerWorker(environments.production).fetch(
    new Request('https://p-sunset.carrottickets.com/go/' + id),
    env,
  );
  expect(response.status).toBe(502);
});
