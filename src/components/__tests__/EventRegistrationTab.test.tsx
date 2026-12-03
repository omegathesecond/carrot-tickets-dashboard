// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EventRegistrationTab } from '../EventRegistrationTab';
import { apiClient } from '@/lib/api';
import { emptyForm } from '@/registration/form';
import type { Event } from '@/types';
vi.mock('@/lib/api', () => ({ apiClient: { registration: { get: vi.fn(), save: vi.fn(), records: vi.fn(), export: vi.fn() } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
const event = { _id: 'e1', name: 'Usutu', ticketTypes: [{ _id: 'a', name: '5 km' }] } as Event;
function show() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><EventRegistrationTab eventId="e1" event={event}/></QueryClientProvider>); }
it('loads the Usutu template into a reviewable draft and saves it with the new collection point', async () => {
    vi.mocked(apiClient.registration.get).mockResolvedValue({ form: emptyForm() });
    vi.mocked(apiClient.registration.records).mockResolvedValue({ form: emptyForm(), total: 0, page: 1, tickets: [], summary: [] });
    vi.mocked(apiClient.registration.save).mockImplementation(async (_id, form) => ({ ...form, version: 1 }));
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Use Usutu marathon template' }));
    expect(apiClient.registration.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Preview on mobile' }));
    const point = screen.getByLabelText('Nearest pick-up point *') as HTMLSelectElement;
    expect(Array.from(point.options, o => o.value)).toContain('Montigny HQ/ Bhunya');
    fireEvent.click(screen.getByRole('button', { name: 'Save registration form' }));
    await waitFor(() => expect(apiClient.registration.save).toHaveBeenCalledWith('e1', expect.objectContaining({ enabled: true, title: 'Usutu Half Marathon 2027 registration', timing: 'before_payment', version: 0 })));
});
it('surfaces loading errors without offering a fabricated blank form', async () => {
    vi.mocked(apiClient.registration.get).mockRejectedValue(new Error('Service unavailable'));
    vi.mocked(apiClient.registration.records).mockResolvedValue({ form: emptyForm(), total: 0, page: 1, tickets: [], summary: [] });
    show();
    await screen.findByRole('alert');
    expect(screen.getByText(/Service unavailable/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save registration form' })).toBeNull();
});
