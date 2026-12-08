// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ViewerFinancials } from '../ViewerFinancials';
const viewer = vi.hoisted(() => ({ active: true, loading: false, error: '', dashboard: { sections: ['financial'], owner: { name: 'Owner' }, events: [{ _id: 'event1', name: 'Concert' }] } }));
vi.mock('@/contexts/ViewerDashboardContext', () => ({ useViewerDashboard: () => viewer }));
vi.mock('@/components/EventFinancialsTab', () => ({ EventFinancialsTab: ({ eventId }: { eventId: string }) => <p>Financials for {eventId}</p> }));
afterEach(cleanup); beforeEach(() => { viewer.error = ''; });
describe('viewer financials', () => {
  it('requires an event and mounts the organizer financial view for the selected grant', () => {
    render(<ViewerFinancials />); expect(screen.queryByText('Financials for event1')).toBeNull();
    fireEvent.change(screen.getByLabelText('Select event'), { target: { value: 'event1' } });
    expect(screen.getByText('Financials for event1')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /withdraw|payout/i })).toBeNull();
  });
  it('removes the view after revocation', () => { viewer.error = 'Access revoked'; render(<ViewerFinancials />); expect(screen.getByRole('alert').textContent).toBe('Access revoked'); expect(screen.queryByLabelText('Select event')).toBeNull(); });
});
