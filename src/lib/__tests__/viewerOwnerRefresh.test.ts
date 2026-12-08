// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
function storage() { const values = new Map<string, string>(); return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); }, clear: () => values.clear() }; }
beforeEach(() => { vi.resetModules(); vi.stubGlobal('localStorage', storage()); vi.stubGlobal('sessionStorage', storage()); vi.stubGlobal('window', { location: { pathname: '/events', href: 'existing-page' } }); vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Token has expired' }), { status: 401 })).mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Invalid refresh token' }), { status: 401 }))); });
afterEach(() => { vi.unstubAllGlobals(); });
it.each(['invitation', 'viewer reload'] as const)('a failed owner refresh cannot replace %s with the owner login page', async mode => {
  if (mode === 'invitation') window.location.pathname = '/viewer-entry';
  else sessionStorage.setItem('carrot_dashboard_viewer_session', 'viewer-session');
  const { apiClient } = await import('../api');
  apiClient.setToken('owner-access', 'owner-refresh');
  await expect(apiClient.events.getEvent('event1')).rejects.toThrow('Session expired');
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(window.location.href).toBe('existing-page');
  if (mode === 'viewer reload') expect(sessionStorage.getItem('carrot_dashboard_viewer_session')).toBe('viewer-session');
});
it('keeps the existing normal owner-login redirect when refresh fails', async () => {
  const { apiClient } = await import('../api');
  apiClient.setToken('owner-access', 'owner-refresh');
  await expect(apiClient.events.getEvent('event1')).rejects.toThrow('Session expired');
  expect(window.location.href).toBe('/login');
});
