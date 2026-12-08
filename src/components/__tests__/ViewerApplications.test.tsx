// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ViewerApplications } from '../ViewerApplications';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped', loading: false, error: '', dashboard: { grantId: 'grant', owner: { name: 'Owner' }, sections: ['applications'], events: [{ _id: 'event1', name: 'Concert' }] } }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/lib/viewerDashboard', () => ({ viewerRequest: vi.fn() }));
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockResolvedValue({ rows: [{ _id: 'app1', createdAt: '2026-12-10T12:00:00Z', status: 'pending', paymentStatus: 'unpaid', stallType: 'Food', profile: { businessName: 'Business', contactName: 'Contact', email: 'mail@example.test', phone: '268123' } }], total: 1, limit: 50 }); });
function setup() { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); render(<QueryClientProvider client={client}><ViewerApplications /></QueryClientProvider>); }
describe('viewer applications', () => {
  it('uses the organizer application heading with scoped data and no management actions', async () => {
    setup(); expect(await screen.findByText('Business')).toBeTruthy(); expect(viewerRequest).toHaveBeenCalledWith('/sections/applications?page=1', 'scoped');
    expect(screen.queryByRole('button', { name: /approve|reject|publish|delete|download/i })).toBeNull();
  });
  it('hides data when the grant is revoked', () => { viewer.error = 'Access revoked'; setup(); expect(screen.getByRole('alert').textContent).toBe('Access revoked'); expect(viewerRequest).not.toHaveBeenCalled(); });
});
