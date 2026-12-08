// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ViewerEvents } from '../ViewerEvents';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped', loading: false, error: '', dashboard: { grantId: 'grant', owner: { name: 'Owner' }, sections: ['events'], events: [{ _id: 'event1', name: 'Concert' }] } }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/lib/viewerDashboard', () => ({ viewerRequest: vi.fn() }));
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockResolvedValue({ rows: [{ _id: 'event1', name: 'Concert', venue: 'Theatre', eventDate: '2026-12-10', startTime: '2026-12-10T12:00:00Z', endTime: '2026-12-10T15:00:00Z', capacity: 100, ticketTypes: [], totalTicketsSold: 1, status: 'published' }], total: 1, limit: 50 }); });
function setup(path = '/events?eventId=event1') { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><ViewerEvents /></MemoryRouter></QueryClientProvider>); }
describe('viewer event list', () => {
  it('uses the organizer event card with a scoped read and no mutation controls', async () => {
    setup(); expect(await screen.findByText('Theatre')).toBeTruthy();
    expect(viewerRequest).toHaveBeenCalledWith('/sections/events?page=1&eventId=event1', 'scoped');
    expect(screen.getByRole('link', { name: /Concert/ }).getAttribute('href')).toBe('/events/event1');
    expect(screen.queryByRole('button', { name: /create|delete|publish|withdraw/i })).toBeNull();
  });
  it('refuses events outside the grant before querying', () => {
    setup('/events?eventId=other'); expect(screen.getByRole('alert')).toBeTruthy(); expect(viewerRequest).not.toHaveBeenCalled();
  });
  it('clears data when the grant is revoked', () => {
    viewer.error = 'Access revoked'; setup(); expect(screen.getByRole('alert').textContent).toBe('Access revoked'); expect(viewerRequest).not.toHaveBeenCalled();
  });
});
