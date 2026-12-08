// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ViewerAttendance } from '../ViewerAttendance';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped', loading: false, error: '', dashboard: { grantId: 'grant', owner: { name: 'Owner' }, sections: ['attendance'], events: [{ _id: 'event1', name: 'Concert' }] } }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/lib/viewerDashboard', () => ({ viewerRequest: vi.fn() }));
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockResolvedValue({ rows: [{ _id: 'scan1', eventId: 'event1', ticketId: { ticketId: 'TICKET1' }, isValid: true, scannedAt: '2026-12-10T12:00:00Z' }], total: 1, limit: 50 }); });
function setup() { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); render(<QueryClientProvider client={client}><ViewerAttendance /></QueryClientProvider>); }
describe('viewer attendance', () => {
  it('uses the organizer scan table with scoped data and no scan action', async () => {
    setup(); expect(await screen.findByText('TICKET1')).toBeTruthy(); expect(screen.getByRole('cell', { name: 'Concert' })).toBeTruthy();
    expect(viewerRequest).toHaveBeenCalledWith('/sections/attendance?page=1', 'scoped');
    expect(screen.queryByRole('button', { name: /validate|check in/i })).toBeNull();
  });
  it('hides data when the grant is revoked', () => { viewer.error = 'Access revoked'; setup(); expect(screen.getByRole('alert').textContent).toBe('Access revoked'); expect(viewerRequest).not.toHaveBeenCalled(); });
});
