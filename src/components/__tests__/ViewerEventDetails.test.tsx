// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ViewerEventDetails } from '../ViewerEventDetails';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped', loading: false, error: '', dashboard: { owner: { name: 'Owner' }, sections: ['events'], events: [{ _id: 'event1', name: 'Concert' }] } }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/lib/viewerDashboard', () => ({ viewerRequest: vi.fn() }));
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockResolvedValue({ rows: [{ _id: 'event1', name: 'Concert', venue: 'Theatre', eventDate: '2026-12-10', startTime: '2026-12-10T12:00:00Z', endTime: '2026-12-10T15:00:00Z', capacity: 100, status: 'published' }] }); });
function setup(path = '/events/event1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Routes><Route path="/events/:id" element={<ViewerEventDetails />} /></Routes></MemoryRouter></QueryClientProvider>);
}
describe('viewer event details', () => {
  it('uses the scoped event read and organizer information card without mutation controls', async () => {
    setup();
    expect(await screen.findByText('Theatre')).toBeTruthy();
    expect(screen.getByText('Event Information')).toBeTruthy();
    expect(viewerRequest).toHaveBeenCalledWith('/sections/events?eventId=event1', 'scoped');
    expect(screen.queryByRole('button', { name: /edit|delete|publish|withdraw/i })).toBeNull();
  });
  it('denies an event outside the live grant without requesting its data', () => {
    setup('/events/other');
    expect(screen.getByRole('alert').textContent).toMatch(/removed or has expired/);
    expect(viewerRequest).not.toHaveBeenCalled();
  });
  it('hides event data when grant verification fails', () => {
    viewer.error = 'Access revoked'; setup();
    expect(screen.getByRole('alert').textContent).toBe('Access revoked');
    expect(viewerRequest).not.toHaveBeenCalled();
  });
});
