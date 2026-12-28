// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { imageUploadSource } from '@/lib/image';
import { UpdateComposer } from '@/components/updates/UpdateComposer';

vi.mock('react-easy-crop', () => ({
  default: ({ onCropComplete }: { onCropComplete: (a: unknown, px: unknown) => void }) => {
    queueMicrotask(() => onCropComplete({}, { x: 0, y: 0, width: 100, height: 100 }));
    return <div data-testid="cropper" />;
  },
}));

const cropResize = vi.hoisted(() => vi.fn());
vi.mock('@/lib/image', () => ({ cropResize, fitResize: vi.fn(async (file: File) => file), imageUploadSource: vi.fn((file: File) => ({original: file})) }));

vi.mock('@/lib/api', () => ({
  apiClient: {
    events: { getEvents: vi.fn().mockResolvedValue({ data: [] }) },
    updates: { init: vi.fn(), uploadToR2: vi.fn(), finalize: vi.fn(), getPublic: vi.fn() },
  },
}));

beforeEach(() => {
  vi.mocked(imageUploadSource).mockReset().mockImplementation(file => ({original: file}));
  vi.mocked(apiClient.updates.init).mockReset().mockResolvedValue({updateId: 'update', uploads: [{index: 0, uploadUrl: 'https://r2.test/upload'}]});
  vi.mocked(apiClient.updates.uploadToR2).mockReset().mockResolvedValue(undefined);
  vi.mocked(apiClient.updates.finalize).mockReset().mockResolvedValue({media: [{status: 'ready'}]});
  cropResize.mockReset();
  cropResize.mockResolvedValue(new File(['c'], 'update.jpg', { type: 'image/jpeg' }));
  global.URL.createObjectURL = vi.fn(() => 'blob:preview');
  global.URL.revokeObjectURL = vi.fn();
});
afterEach(cleanup);

function renderComposer() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <UpdateComposer />
    </QueryClientProvider>,
  );
}

describe('UpdateComposer', () => {
  it('opens the whole image preview with an optional crop', async () => {
    const { container } = renderComposer();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['b'], 'p.png', { type: 'image/png' })] } });
    expect(await screen.findByTestId('full-frame-preview')).toBeTruthy();
    expect(screen.getByRole('button', {name: /^crop$/i})).toBeTruthy();
    expect(screen.queryByTestId('cropper')).toBeNull();
  });

  it('does not open the cropper for a video pick', async () => {
    const { container } = renderComposer();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['b'], 'v.mp4', { type: 'video/mp4' })] } });
    await waitFor(() => expect(screen.queryByTestId('cropper')).toBeNull());
    expect(await screen.findByText('v.mp4')).toBeTruthy();
  });

  it('emits the cropped file once confirmed', async () => {
    const { container } = renderComposer();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['b'], 'p.png', { type: 'image/png' })] } });

    fireEvent.click(await screen.findByRole('button', { name: /^crop$/i }));
    fireEvent.click(await screen.findByRole('button', { name: /use photo/i }));

    expect(await screen.findByText('update.jpg')).toBeTruthy();
    expect(screen.queryByTestId('cropper')).toBeNull();
  });
});

it('sends the original bytes and explicit crop through the current array upload contract', async () => {
  const original = new File(['original PNG'], 'original.png', {type: 'image/png'});
  const crop = {left: 10, top: 5, width: 40, height: 40};
  const {container} = renderComposer();
  fireEvent.change(container.querySelector('input[type="file"]')!, {target: {files: [original]}});
  fireEvent.click(await screen.findByRole('button', {name: /^crop$/i}));
  fireEvent.click(await screen.findByRole('button', {name: /use photo/i}));
  await screen.findByText('update.jpg');
  vi.mocked(imageUploadSource).mockReturnValue({original, crop});
  fireEvent.change(screen.getByRole('textbox'), {target: {value: 'New event photo'}});
  fireEvent.click(screen.getByRole('button', {name: /^post update$/i}));
  await waitFor(() => expect(apiClient.updates.finalize).toHaveBeenCalledWith('update'));
  expect(apiClient.updates.init).toHaveBeenCalledWith({kind: 'image', caption: 'New event photo', eventId: undefined, items: [{ext: 'png', contentType: 'image/png', crop}]});
  expect(apiClient.updates.uploadToR2).toHaveBeenCalledWith('https://r2.test/upload', original);
});
it('surfaces a malformed upload response without uploading or finalizing', async () => {
  vi.mocked(apiClient.updates.init).mockResolvedValue({updateId: 'update', uploads: []});
  const {container} = renderComposer();
  fireEvent.change(container.querySelector('input[type="file"]')!, {target: {files: [new File(['PNG'], 'photo.png', {type: 'image/png'})]}});
  fireEvent.click(await screen.findByRole('button', {name: /use photo/i}));
  await screen.findByText('photo.png');
  fireEvent.change(screen.getByRole('textbox'), {target: {value: 'New event photo'}});
  fireEvent.click(screen.getByRole('button', {name: /^post update$/i}));
  await screen.findByText('The upload could not be prepared. Please retry.');
  expect(apiClient.updates.uploadToR2).not.toHaveBeenCalled();
  expect(apiClient.updates.finalize).not.toHaveBeenCalled();
});
