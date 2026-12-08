// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AttendeeListDownload } from '../AttendeeListDownload';
const mocks = vi.hoisted(() => ({ download: vi.fn(), error: vi.fn(), user: { isSuperAdmin: false, permissions: ['tickets:export_attendees'] } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock('@/lib/api', () => ({ apiClient: { downloadStatement: mocks.download } }));
vi.mock('sonner', () => ({ toast: { error: mocks.error } }));
beforeEach(() => { mocks.user.permissions = ['tickets:export_attendees']; mocks.download.mockReset(); mocks.error.mockReset(); });
afterEach(cleanup);
function show() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}><AttendeeListDownload id="event-1" /></QueryClientProvider>); }
it('downloads the event list and surfaces errors', async () => {
  mocks.download.mockRejectedValue(new Error('Export unavailable'));
  show(); fireEvent.click(screen.getByRole('button', { name: 'Download attendee list' }));
  await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Export unavailable'));
  expect(mocks.download).toHaveBeenCalledWith('/tickets/events/event-1/attendees.csv', 'attendees-event-1.csv');
});
it('hides the action without the dedicated permission', () => {
  mocks.user.permissions = ['tickets:view_sales']; show(); expect(screen.queryByRole('button')).toBeNull();
});
