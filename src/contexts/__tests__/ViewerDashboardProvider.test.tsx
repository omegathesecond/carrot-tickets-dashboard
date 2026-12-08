// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ViewerDashboardProvider } from '../ViewerDashboardProvider';
import { useViewerDashboard } from '../ViewerDashboardContext';
import { viewerRequest, VIEWER_SESSION_KEY } from '@/lib/viewerDashboard';
vi.mock('@/lib/viewerDashboard', async () => ({ ...await vi.importActual('@/lib/viewerDashboard'), viewerRequest: vi.fn() }));
function State() { const state = useViewerDashboard(); return <p>{state.error || state.dashboard?.owner.name || 'Loading'}</p>; }
afterEach(() => { cleanup(); sessionStorage.clear(); vi.useRealTimers(); vi.resetAllMocks(); });
describe('viewer grant expiry', () => {
  it('removes dashboard data at expiry even before the next polling interval', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-10T12:00:00Z')); sessionStorage.setItem(VIEWER_SESSION_KEY, 'token');
    vi.mocked(viewerRequest).mockResolvedValue({ owner: { name: 'Owner' }, sections: ['events'], events: [], expiresAt: '2026-12-10T12:00:05Z' });
    render(<ViewerDashboardProvider><State /></ViewerDashboardProvider>); await act(async () => {});
    expect(screen.getByText('Owner')).toBeTruthy(); await act(async () => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText('Dashboard access has expired.')).toBeTruthy(); expect(screen.queryByText('Owner')).toBeNull();
  });
});
