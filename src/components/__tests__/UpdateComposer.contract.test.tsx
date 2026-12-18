// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UpdateComposer } from '@/components/updates/UpdateComposer';

const data = vi.hoisted(() => ({ original: null as File | null, preview: null as File | null }));
vi.mock('@/components/ImageCropperDialog', () => ({ ImageCropperDialog: ({ onCropped }: { onCropped: (file: File) => void }) => <button onClick={() => onCropped(data.preview!)}>Use photo</button> }));
vi.mock('@/lib/image', () => ({ imageUploadSource: () => ({ original: data.original!, crop: { left: 3, top: 4, width: 100, height: 100 } }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('posts the API items contract, uploads original bytes, and finalizes the indexed upload', async () => {
  data.original = new File(['original'], 'source.png', { type: 'image/png' });
  data.preview = new File(['preview'], 'preview.jpg', { type: 'image/jpeg' });
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() }));
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === 'https://upload.example/image') return new Response('', { status: 200 });
    const body = url.includes('/finalize') ? { media: [{ status: 'ready' }] }
      : options?.method === 'POST' ? { updateId: 'u1', uploads: [{ index: 0, uploadUrl: 'https://upload.example/image' }] }
      : { data: [] };
    return new Response(JSON.stringify({ success: true, data: body }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<QueryClientProvider client={client}><UpdateComposer /></QueryClientProvider>);
  fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [data.original] } });
  fireEvent.click(screen.getByText('Use photo'));
  fireEvent.change(screen.getByPlaceholderText(/what's happening/i), { target: { value: 'Hello' } });
  fireEvent.click(screen.getByRole('button', { name: /post update/i }));
  await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/u1/finalize'))).toBe(true));
  const create = fetchMock.mock.calls.find(([url, opts]) => String(url).endsWith('/tickets/updates') && opts?.method === 'POST')!;
  expect(JSON.parse(String(create[1]?.body))).toEqual({ kind: 'image', caption: 'Hello', items: [{ ext: 'png', contentType: 'image/png', crop: { left: 3, top: 4, width: 100, height: 100 } }] });
  const upload = fetchMock.mock.calls.find(([url]) => url === 'https://upload.example/image')!;
  expect(upload[1]?.body).toBe(data.original);
  expect(upload[1]?.headers).toEqual({ 'Content-Type': 'image/png' });
});
