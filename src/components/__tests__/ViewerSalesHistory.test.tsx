// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ViewerSalesHistory } from '../ViewerSalesHistory';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped', loading: false, error: '', dashboard: { grantId: 'grant', owner: { name: 'Owner' }, sections: ['ticket_sales'], events: [{ _id: 'event1', name: 'Concert' }] } }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/lib/viewerDashboard', () => ({ viewerRequest: vi.fn() }));
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockResolvedValue({ rows: [{ _id: 'sale1', eventId: 'event1', createdAt: '2026-12-10T12:00:00Z', customerName: 'Buyer', customerPhone: '268123', quantity: 1, totalAmount: 100, currency: 'SZL', paymentMethod: 'cash', paymentStatus: 'completed' }], total: 1, limit: 50 }); });
function setup() { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); render(<QueryClientProvider client={client}><ViewerSalesHistory /></QueryClientProvider>); }
describe('viewer sales history', () => {
  it('uses the organizer sales table with scoped data and no export', async () => {
    setup(); expect(await screen.findByText('Buyer')).toBeTruthy(); expect(screen.getByRole('cell', { name: 'Concert' })).toBeTruthy();
    expect(viewerRequest).toHaveBeenCalledWith('/sections/ticket_sales?page=1', 'scoped');
    expect(screen.queryByRole('button', { name: /export|withdraw|refund/i })).toBeNull();
  });
  it('hides data when the grant is revoked', () => { viewer.error = 'Access revoked'; setup(); expect(screen.getByRole('alert').textContent).toBe('Access revoked'); expect(viewerRequest).not.toHaveBeenCalled(); });
});
