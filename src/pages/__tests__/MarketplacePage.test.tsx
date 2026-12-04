// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { newOpportunity } from '@/lib/marketplace';
import type { MarketOptions } from '@/types/marketplace';

const { marketplace, auth } = vi.hoisted(() => ({ marketplace: vi.fn(), auth: { userType: 'vendor' } }));
vi.mock('@/lib/api', () => ({ apiClient: { marketplace } }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: auth }),
}));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.resetAllMocks(); auth.userType = 'vendor'; });

it('preserves the linked event and poster when editing an opportunity from the website', async () => {
  const options: MarketOptions = {
    marketTypes: ['Weekly Markets'], availability: [], certificateTypes: [], regions: {},
  };
  const opportunity = {
    ...newOpportunity(options),
    _id: '111111111111111111111111', organiser: 'City Markets', name: 'Summer market',
    location: 'Mbabane', description: 'Local makers', dates: ['2099-11-18'],
    applicationDeadline: '2099-11-10T12:00:00.000Z', paymentDeadline: '2099-11-12T12:00:00.000Z',
    cancellationTerms: 'Refund before deadline',
    eventId: '222222222222222222222222', posterUrl: 'https://example.com/poster.png',
  };
  marketplace.mockImplementation(async (path: string, init?: RequestInit) => {
    if (init) return opportunity;
    if (path === '/options') return options;
    return { items: [opportunity] };
  });
  render(<MarketplacePage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
  fireEvent.change(screen.getByLabelText('Market name'), { target: { value: 'Updated market' } });
  fireEvent.submit(screen.getByLabelText('Market name').closest('form')!);
  await waitFor(() => expect(marketplace).toHaveBeenCalledWith(
    '/manage/opportunities/' + opportunity._id,
    expect.objectContaining({ method: 'PUT' }),
  ));
  const call = marketplace.mock.calls.find(([, init]) => init?.method === 'PUT')!;
  const payload = JSON.parse(call[1].body);
  expect(payload).toMatchObject({
    name: 'Updated market', eventId: opportunity.eventId, posterUrl: opportunity.posterUrl,
  });
  expect(payload).not.toHaveProperty('_id');
  expect(payload).not.toHaveProperty('organiser');
  expect(payload).not.toHaveProperty('status');
});

it('creates and publishes once, retaining the draft for retry if publication fails', async () => {
  const options: MarketOptions = { marketTypes: ['Weekly Markets'], availability: [], certificateTypes: [], regions: {} };
  let rejectPublish = true;
  marketplace.mockImplementation(async (path: string, init?: RequestInit) => {
    if (!init) return path === '/options' ? options : { items: [] };
    if (init.method === 'POST' || init.method === 'PUT') return { _id: 'draft-id' };
    if (rejectPublish) { rejectPublish = false; throw new Error('Publish failed'); }
    return {};
  });
  render(<MarketplacePage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Create opportunity' }));
  const form = screen.getByLabelText('Market name').closest('form')!;
  const publish = screen.getByRole('button', { name: 'Publish opportunity' });
  fireEvent(form, new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: publish }));
  await screen.findByRole('alert');
  expect(screen.getByText('Publish failed')).toBeTruthy();
  fireEvent(form, new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: publish }));
  await screen.findByText('Opportunity published.');
  expect(marketplace.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
  expect(marketplace.mock.calls.filter(([, init]) => init?.method === 'PUT')).toHaveLength(1);
  expect(marketplace.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(2);
});

it('confirms deletion, retains review access, and hides controls for deleted opportunities', async () => {
  const options: MarketOptions = { marketTypes: [], availability: [], certificateTypes: [], regions: {} };
  const opportunity = { ...newOpportunity(options), _id: 'market-1', name: 'Market', organiser: 'Owner', location: 'Mbabane', dates: [], status: 'published' };
  let deleted = false;
  marketplace.mockImplementation(async (path: string, init?: RequestInit) => {
    if (init?.method === 'DELETE') { deleted = true; return {}; }
    if (path === '/options') return options;
    if (path.endsWith('/applications')) return { items: [], certificates: [] };
    return { items: [{ ...opportunity, status: deleted ? 'deleted' : 'published' }] };
  });
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  render(<MarketplacePage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete opportunity' }));
  expect(marketplace).not.toHaveBeenCalledWith('/manage/opportunities/market-1', expect.objectContaining({ method: 'DELETE' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete opportunity' }));
  await waitFor(() => expect(marketplace).toHaveBeenCalledWith('/manage/opportunities/market-1', { method: 'DELETE' }));
  await screen.findByText('deleted');
  for (const name of ['Delete opportunity', 'Edit', 'Publish', 'Pause', 'Close', 'Change application deadline']) {
    expect(screen.queryByRole('button', { name })).toBeNull();
  }
  fireEvent.click(screen.getByRole('button', { name: 'Review applications' }));
  await waitFor(() => expect(marketplace).toHaveBeenCalledWith('/manage/opportunities/market-1/applications'));
  expect(confirm).toHaveBeenCalledTimes(2);
  confirm.mockRestore();
});

 it('does not expose management to non-vendor accounts', () => {
  auth.userType = 'sub-user';
  render(<MarketplacePage />);
  expect(screen.queryByRole('button', { name: 'Delete opportunity' })).toBeNull();
  expect(marketplace).not.toHaveBeenCalled();
});

it('surfaces a deletion authorization failure', async () => {
  const options: MarketOptions = { marketTypes: [], availability: [], certificateTypes: [], regions: {} };
  const opportunity = { ...newOpportunity(options), _id: 'market-1', name: 'Market', organiser: 'Owner', location: 'Mbabane', dates: [], status: 'published' };
  marketplace.mockImplementation(async (path: string, init?: RequestInit) => {
    if (init?.method === 'DELETE') throw new Error('Forbidden');
    return path === '/options' ? options : { items: [opportunity] };
  });
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  render(<MarketplacePage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete opportunity' }));
  expect((await screen.findByRole('alert')).textContent).toContain('Forbidden');
  expect(screen.getByRole('button', { name: 'Delete opportunity' })).toBeTruthy();
});
