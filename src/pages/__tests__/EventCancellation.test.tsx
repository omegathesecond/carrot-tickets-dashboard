// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EventDetailsPage } from '../EventDetailsPage';
import { apiClient } from '@/lib/api';
import type { Event } from '@/types';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({
  user: { _id: 'owner', userType: 'vendor', permissions: ['tickets:view_revenue', 'tickets:publish_event'] },
}) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('asks for a public reason, confirms once and links the cancelled event to refunds', async () => {
  const date = '2027-06-01T12:00:00Z';
  const event = { _id: 'abc', name: 'Festival', venue: 'Test Hall', eventId: 'EVT-001', status: 'published',
    startTime: date, eventDate: date, endTime: date, createdAt: date, updatedAt: date, ticketTypes: [],
    totalRevenue: 100, totalTicketsSold: 1, ticketing: 'carrot', currency: 'SZL' } as unknown as Event;
  const cancelled = { ...event, status: 'cancelled' as const, cancellationReason: 'Road closed' };
  vi.spyOn(apiClient.events, 'getEvent').mockResolvedValueOnce(event).mockResolvedValue(cancelled);
  vi.spyOn(apiClient.sales, 'getSales').mockResolvedValue({ data: [] } as never);
  vi.spyOn(apiClient.scans, 'getScans').mockResolvedValue({ data: [] } as never);
  const cancel = vi.spyOn(apiClient.events, 'cancelEvent').mockResolvedValue(cancelled);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/abc']}>
    <Routes><Route path="/events/:id" element={<EventDetailsPage />} /></Routes>
  </MemoryRouter></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel event' }));
  const dialog = within(screen.getByRole('dialog'));
  const confirm = dialog.getByRole('button', { name: 'Cancel event' }) as HTMLButtonElement;
  expect(confirm.disabled).toBe(true);
  expect(cancel).not.toHaveBeenCalled();
  fireEvent.change(dialog.getByLabelText('Public cancellation reason'), { target: { value: ' Road closed ' } });
  fireEvent.click(confirm);
  const link = await screen.findByRole('link', { name: /Review ticket refunds/ });
  expect(link.getAttribute('href')).toBe('/ticket-refunds?eventId=abc');
  expect(cancel).toHaveBeenCalledWith('abc', 'Road closed');
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Cancel event' })).toBeNull();
});
