// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ViewerAccessPage } from '../ViewerAccessPage';
const search = vi.fn(); const list = vi.fn(); const events = vi.fn(); const invite = vi.fn(); const revoke = vi.fn();
const user = { _id: 'staff', vendorId: 'owner', permissions: ['tickets:manage_access'] };
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user }) }));
vi.mock('@/lib/api', () => ({ apiClient: { viewerAccess: { search: (...a: unknown[]) => search(...a), list: (...a: unknown[]) => list(...a), events: (...a: unknown[]) => events(...a), invite: (...a: unknown[]) => invite(...a), revoke: (...a: unknown[]) => revoke(...a) } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); list.mockResolvedValue([]); events.mockResolvedValue([{ _id: 'event1', name: 'Allowed event' }]); search.mockResolvedValue({ people: [{ id: 'buyer1', type: 'buyer', name: 'Ada', username: 'ada', avatarUrl: 'https://example.test/ada.jpg' }] }); invite.mockResolvedValue({}); });
function setup() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ViewerAccessPage /></QueryClientProvider>); }
describe('dashboard access', () => {
  it('uses the staff vendor and submits only the chosen event and sections', async () => {
    setup();
    fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'Ada' } });
    fireEvent.click(await screen.findByRole('button', { name: /Ada.*@ada/ }));
    fireEvent.click(await screen.findByLabelText('Allowed event'));
    fireEvent.click(screen.getByLabelText('Events'));
    fireEvent.click(screen.getByRole('button', { name: 'Send invitation' }));
    await waitFor(() => expect(invite).toHaveBeenCalledWith('owner', { buyerId: 'buyer1', allEvents: false, eventIds: ['event1'], sections: ['events'] }));
  });
  it('searches as the user types and hides stale results', async () => {
    setup();
    const input = screen.getByLabelText('Search users');
    fireEvent.change(input, { target: { value: 'Ada' } });
    expect(await screen.findByRole('button', { name: /Ada.*@ada/ })).toBeTruthy();
    expect(search).toHaveBeenCalledWith('owner', 'Ada');
    expect(screen.getByRole('button', { name: /Ada.*@ada/ }).querySelector('img')?.getAttribute('src')).toBe('https://example.test/ada.jpg');
    fireEvent.change(input, { target: { value: 'Al' } });
    expect(screen.queryByRole('button', { name: /Ada.*@ada/ })).toBeNull();
    await waitFor(() => expect(search).toHaveBeenCalledWith('owner', 'Al'));
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.queryByRole('button', { name: /Ada.*@ada/ })).toBeNull();
  });
  it('shows a picker error instead of inventing events', async () => {
    events.mockRejectedValue(new Error('Picker unavailable'));
    setup();
    expect((await screen.findByRole('alert')).textContent).toContain('Picker unavailable');
    expect((screen.getByRole('button', { name: 'Send invitation' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

it('invites an existing organizer without treating its id as a buyer id', async () => {
  search.mockResolvedValue({ people: [{ id: 'organizer1', type: 'vendor', name: 'Organizer', username: 'organizer', avatarUrl: null }] });
  setup();
  fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'Organizer' } });
  fireEvent.click(await screen.findByRole('button', { name: /Organizer.*@organizer/ }));
  fireEvent.click(await screen.findByLabelText('Allowed event'));
  fireEvent.click(screen.getByLabelText('Events'));
  fireEvent.click(screen.getByRole('button', { name: 'Send invitation' }));
  await waitFor(() => expect(invite).toHaveBeenCalledWith('owner', { recipientVendorId: 'organizer1', allEvents: false, eventIds: ['event1'], sections: ['events'] }));
});

it('sends only an owner-selected expiry, in the current timezone', async () => {
  setup();
  fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'Ada' } });
  fireEvent.click(await screen.findByRole('button', { name: /Ada.*@ada/ }));
  fireEvent.click(await screen.findByLabelText('Allowed event'));
  fireEvent.click(screen.getByLabelText('Events'));
  fireEvent.change(screen.getByLabelText('Expires (optional)'), { target: { value: '2030-12-12T12:00' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send invitation' }));
  await waitFor(() => expect(invite).toHaveBeenCalledWith('owner', { buyerId: 'buyer1', allEvents: false, eventIds: ['event1'], sections: ['events'], expiresAt: new Date('2030-12-12T12:00').toISOString() }));
});
