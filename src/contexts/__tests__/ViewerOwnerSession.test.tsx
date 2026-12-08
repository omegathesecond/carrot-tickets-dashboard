// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '../AuthContext';
import { apiClient } from '@/lib/api';
import { VIEWER_SESSION_KEY } from '@/lib/viewerDashboard';
vi.mock('@/lib/api', () => ({ apiClient: { auth: { getMe: vi.fn() } } }));
function Probe() { const { user } = useAuth(); return <p>{user ? user.businessName : 'No owner session loaded'}</p>; }
function setup() { return render(<QueryClientProvider client={new QueryClient()}><AuthProvider><Probe /></AuthProvider></QueryClientProvider>); }
beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear(); localStorage.setItem('keshless_tickets_token', 'existing-owner-access'); localStorage.setItem('keshless_tickets_refresh_token', 'existing-owner-refresh'); });
afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); });
it('opens an invitation without initializing an unrelated expired owner session', async () => {
  window.history.replaceState(null, '', '/viewer-entry#handoff=one-time-link');
  vi.mocked(apiClient.auth.getMe).mockRejectedValue(new Error('Token has expired'));
  await act(async () => { setup(); });
  expect(apiClient.auth.getMe).not.toHaveBeenCalled();
  expect(localStorage.getItem('keshless_tickets_token')).toBe('existing-owner-access');
  expect(localStorage.getItem('keshless_tickets_refresh_token')).toBe('existing-owner-refresh');
});
it('keeps the recipient viewer channel separate on dashboard reload', async () => {
  window.history.replaceState(null, '', '/events/event1');
  sessionStorage.setItem(VIEWER_SESSION_KEY, 'scoped-viewer-session');
  await act(async () => { setup(); });
  expect(apiClient.auth.getMe).not.toHaveBeenCalled();
  expect(screen.getByText('No owner session loaded')).toBeTruthy();
  expect(sessionStorage.getItem(VIEWER_SESSION_KEY)).toBe('scoped-viewer-session');
});
it('still initializes the normal owner dashboard outside viewer mode', async () => {
  window.history.replaceState(null, '', '/events');
  vi.mocked(apiClient.auth.getMe).mockResolvedValue({ _id: 'owner1', businessName: 'My organizer', role: 'tickets_owner' } as Awaited<ReturnType<typeof apiClient.auth.getMe>>);
  setup();
  expect(await screen.findByText('My organizer')).toBeTruthy();
  expect(apiClient.auth.getMe).toHaveBeenCalledTimes(1);
});
