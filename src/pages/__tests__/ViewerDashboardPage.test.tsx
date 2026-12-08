// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from '@/components/layout/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardPage } from '@/pages/DashboardPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { viewerRequest } from '@/lib/viewerDashboard';
const viewer = vi.hoisted(() => ({ active: true, token: 'scoped-token', loading: false, error: '', dashboard: { grantId: 'grant1', owner: { id: 'owner1', name: 'Granting organizer' }, sections: ['dashboard', 'reports', 'events', 'attendance'], events: [{ _id: 'event1', name: 'Shared concert' }, { _id: 'event2', name: 'Second concert' }] }, exit: vi.fn(), start: vi.fn() }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { businessName: 'My separate organizer', userType: 'vendor', operatorType: 'events', isSuperAdmin: true }, isAuthenticated: false, isLoading: false }) }));
vi.mock('@/hooks/useMyVenue', () => ({ useMyVenue: () => ({ data: null, isError: false }) }));
vi.mock('@/components/VerificationBanner', () => ({ VerificationBanner: () => <div>Owner verification controls</div> }));
vi.mock('@/lib/viewerDashboard', async () => ({ ...await vi.importActual('@/lib/viewerDashboard'), viewerRequest: vi.fn() }));
vi.mock('recharts', async () => { const React = await import('react'); const box = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>; return Object.fromEntries(['LineChart','Line','AreaChart','Area','BarChart','Bar','PieChart','Pie','Cell','XAxis','YAxis','CartesianGrid','Tooltip','Legend','ResponsiveContainer'].map(key => [key, box])); });
afterEach(cleanup);
beforeEach(() => { viewer.error = ''; vi.mocked(viewerRequest).mockReset().mockImplementation(async path => ({ rows: [String(path).includes('/dashboard?') ? { stats: { totalRevenue: 120, ticketsSold: 2, activeEvents: 1, todayScans: 1 }, revenue: { revenueByPaymentMethod: [], revenueByEvent: [], revenueByChannel: [], dailyRevenue: [] } } : { revenueByPaymentMethod: [], revenueByEvent: [], revenueByChannel: [], dailyRevenue: [] }] })); });
function setup(path = '/') { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Routes><Route element={<ProtectedRoute><Layout /></ProtectedRoute>}><Route index element={<DashboardPage />} /><Route path="analytics" element={<AnalyticsPage />} /><Route path="settings" element={<button>Owner edit event</button>} /></Route></Routes></MemoryRouter></QueryClientProvider>); }
describe('read-only access inside the organizer dashboard', () => {
  it('uses the organizer dashboard and a selected event scoped to the granting owner', async () => {
    setup(); fireEvent.change(screen.getByLabelText('Select event'), { target: { value: 'event1' } });
    await waitFor(() => expect(viewerRequest).toHaveBeenCalledWith('/sections/dashboard?eventId=event1', 'scoped-token'));
    expect(await screen.findByText('Tickets Sold')).toBeTruthy(); expect(screen.queryByText('Owner verification controls')).toBeNull();
    for (const name of ['Users', 'Settings', 'Payouts', 'Manage dashboard access']) expect(screen.queryByRole('link', { name })).toBeNull();
  });
  it('uses organizer analytics with the selected event and denies direct management routes', async () => {
    setup('/analytics'); fireEvent.change(screen.getByLabelText('Select event'), { target: { value: 'event2' } });
    await waitFor(() => expect(viewerRequest).toHaveBeenCalledWith('/sections/reports?eventId=event2', 'scoped-token'));
    cleanup(); setup('/settings'); expect(screen.getByRole('alert').textContent).toMatch(/Access not granted/); expect(screen.queryByText('Owner edit event')).toBeNull();
  });
  it('removes the view when access is revoked', () => { viewer.error = 'Access revoked'; setup(); expect(screen.getByRole('alert').textContent).toBe('Access revoked'); expect(viewerRequest).not.toHaveBeenCalled(); });
});
