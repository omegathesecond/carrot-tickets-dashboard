import { afterEach, expect, it, vi } from 'vitest';
import worker from '../../../../storefront/public/_worker.js';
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
