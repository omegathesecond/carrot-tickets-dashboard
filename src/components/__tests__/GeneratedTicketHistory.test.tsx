// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GeneratedTicketHistory } from '../GeneratedTicketHistory';
const { getSales, ticketPdfBytes, ticketBundlePdf } = vi.hoisted(() => ({ getSales: vi.fn(), ticketPdfBytes: vi.fn(), ticketBundlePdf: vi.fn() }));
vi.mock('@/lib/api', () => ({ apiClient: { sales: { getSales }, ticketDocs: { ticketPdfBytes, ticketBundlePdf } } }));
vi.mock('@/lib/ticketDownloads', () => ({ saveBlob: vi.fn(), downloadTicketBundles: vi.fn(async (ids, fetch) => fetch(ids)) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('opens completed history and downloads the existing ticket without issuing another sale', async () => {
  getSales.mockResolvedValue({ data: [{ _id: 'sale', customerName: 'Ada', customerEmail: 'ada@example.com', customerPhone: '123', event: { name: 'Concert', startTime: '2026-08-15T21:30:00Z', endTime: '2026-08-16T01:00:00Z' }, soldAt: '2026-01-01', quantity: 1, totalAmount: 0, ticketIds: [{ ticketId: 'TKT-1', customerName: 'Ada', ticketType: 'VIP', status: 'valid', createdAt: '2026-01-01' }] }], pagination: { pages: 1, total: 1 } });
  ticketPdfBytes.mockResolvedValue(new Blob(['pdf']));
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><GeneratedTicketHistory /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: /ada@example.com/i }));
  expect(screen.getAllByText('Sat, 15 Aug 2026 · 23:30 - Sun, 16 Aug 2026 · 03:00')).toHaveLength(2);
  expect(screen.getByText(/TKT-1/)).toBeTruthy();
  expect(screen.getAllByText(/valid/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: 'Download ticket' }));
  await waitFor(() => expect(ticketPdfBytes).toHaveBeenCalledWith('TKT-1'));
  expect(getSales).toHaveBeenCalledWith({ generatedHistory: true, page: 1, limit: 25 });
});
