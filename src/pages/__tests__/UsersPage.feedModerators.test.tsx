// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UsersPage } from '@/pages/UsersPage';

const mocks = vi.hoisted(() => ({ search: vi.fn(), setCandidate: vi.fn(), list: vi.fn().mockResolvedValue([]), admin: true }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { isSuperAdmin: mocks.admin } }) }));
vi.mock('@/lib/api', () => ({ apiClient: { users: { analytics: vi.fn().mockResolvedValue({ signups: [] }), list: vi.fn().mockResolvedValue({ users: [] }) }, feedModerators: { list: mocks.list, set: vi.fn(), search: mocks.search, setCandidate: mocks.setCandidate } } }));
vi.mock('recharts', () => ({ LineChart: () => null, Line: () => null, XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null, ResponsiveContainer: () => null }));
function mount() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><UsersPage /></QueryClientProvider>); }
afterEach(() => { cleanup(); vi.clearAllMocks(); mocks.admin = true; });
it('searches and grants a matching registered user', async () => {
  mocks.search.mockResolvedValue([{ id: '1', name: 'Alice', username: 'alice', enabled: false }]);
  mocks.setCandidate.mockResolvedValue({ enabled: true });
  mount(); fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'alice' } });
  fireEvent.click(await screen.findByLabelText('Allow Alice to hide posts'));
  await waitFor(() => expect(mocks.setCandidate).toHaveBeenCalledWith('1', true));
  await waitFor(() => expect(mocks.search.mock.calls.length).toBeGreaterThan(1));
});
it('shows empty results and failures', async () => {
  mocks.search.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'));
  mount(); const input = screen.getByLabelText('Search users');
  fireEvent.change(input, { target: { value: 'nobody' } });
  await screen.findByText('No users match your search.');
  fireEvent.change(input, { target: { value: 'failure' } });
  await screen.findByRole('alert');
});
it('does not expose search to non-admins', () => {
  mocks.admin = false; mount(); expect(screen.queryByLabelText('Search users')).toBeNull(); expect(mocks.search).not.toHaveBeenCalled();
});

it('shows a granted buyer after reload and revokes through the buyer endpoint', async () => {
  mocks.list.mockResolvedValue([{ kind: 'buyer', id: 'buyer1', name: 'Bob', enabled: true }]);
  mocks.setCandidate.mockResolvedValue({ enabled: false });
  mount();
  fireEvent.click(await screen.findByLabelText('Allow Bob to hide posts'));
  await waitFor(() => expect(mocks.setCandidate).toHaveBeenCalledWith('buyer1', false));
  await waitFor(() => expect(mocks.list.mock.calls.length).toBeGreaterThan(1));
});
