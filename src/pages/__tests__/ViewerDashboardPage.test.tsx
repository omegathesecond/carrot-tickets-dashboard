// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped-token', loading: false, error: '', dashboard: { grantId: 'grant1', owner: { id: 'owner1', name: 'Granting organizer' }, sections: ['dashboard', 'events', 'attendance'], events: [{ _id: 'event1', name: 'Shared concert' }, { _id: 'event2', name: 'Second concert' }] }, exit: vi.fn(), start: vi.fn() }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { businessName: 'My separate organizer', userType: 'vendor', operatorType: 'events', isSuperAdmin: true }, isAuthenticated: false, isLoading: false }) }));
vi.mock('@/hooks/useMyVenue', () => ({ useMyVenue: () => ({ data: null, isError: false }) }));
vi.mock('@/components/VerificationBanner', () => ({ VerificationBanner: () => <div>Owner verification controls</div> }));
vi.mock('@/lib/viewerDashboard', async () => ({ ...await vi.importActual('@/lib/viewerDashboard'), viewerRequest: vi.fn() }));
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockResolvedValue({ rows: [{ _id: 'event1', name: 'Shared concert', status: 'published' }], total: 1, page: 1, limit: 50 }); });
function setup(path = '/?eventId=event1') { render(<MemoryRouter initialEntries={[path]}><Routes><Route element={<ProtectedRoute><Layout /></ProtectedRoute>}><Route path="*" element={<button>Owner edit event</button>} /></Route></Routes></MemoryRouter>); }
describe('read-only access inside the organizer dashboard', () => {
  it('uses the real layout, granting owner and selected event without mounting owner actions', async () => {
    setup();
    expect(await screen.findByRole('heading', { name: 'Shared concert' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Granting organizer' })).toBeTruthy();
    expect(viewerRequest).toHaveBeenCalledWith('/sections/dashboard?page=1&eventId=event1', 'scoped-token');
    expect(screen.queryByText('Owner edit event')).toBeNull();
    expect(screen.queryByText('Owner verification controls')).toBeNull();
    for (const name of ['Users', 'Settings', 'Payouts', 'Manage dashboard access', 'Complimentary / Sell Tickets']) expect(screen.queryByRole('link', { name })).toBeNull();
    expect(screen.getByRole('link', { name: 'Attendance' })).toBeTruthy();
    expect(screen.queryByText('My separate organizer')).toBeNull();
  });
  it('changes event within the granting organizer scope and blocks ungranted routes', async () => {
    setup();
    fireEvent.change(await screen.findByLabelText('Select event'), { target: { value: 'event2' } });
    await waitFor(() => expect(viewerRequest).toHaveBeenCalledWith('/sections/dashboard?page=1&eventId=event2', 'scoped-token'));
    cleanup(); vi.mocked(viewerRequest).mockClear(); setup('/settings');
    expect(await screen.findByRole('heading', { name: 'Access not granted' })).toBeTruthy();
    expect(viewerRequest).not.toHaveBeenCalled();
  });
  it('clears visible data and shows the real failure after access is revoked', async () => {
    viewer.error = 'Dashboard access was removed or has expired';
    setup();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Shared concert' })).toBeNull();
    expect(viewerRequest).not.toHaveBeenCalled();
  });
});
