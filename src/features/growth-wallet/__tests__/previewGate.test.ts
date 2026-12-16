import { afterEach, expect, it, vi } from 'vitest';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});
it('does not expose the sample preview in a production API build', async () => {
  vi.stubEnv('DEV', false);
  vi.stubEnv('VITE_API_URL', 'https://api.carrottickets.com/api');
  expect(
    (await import('@/lib/growthWalletPreview')).growthWalletPreviewEnabled,
  ).toBe(false);
});
it('exposes the sample preview in the existing dev API environment', async () => {
  vi.stubEnv('DEV', false);
  vi.stubEnv('VITE_API_URL', 'https://dev-api.carrottickets.com/api');
  expect(
    (await import('@/lib/growthWalletPreview')).growthWalletPreviewEnabled,
  ).toBe(true);
});
