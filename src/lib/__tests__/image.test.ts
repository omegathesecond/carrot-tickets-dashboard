// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cropResize, fitResize, imageUploadSource, appendImageUpload } from '@/lib/image';

// jsdom decodes no images and implements no canvas. Stand both up so the
// pure geometry logic in cropResize is what's actually under test.
let drawImageArgs: unknown[] = [];
let toBlobResult: Blob | null = new Blob(['x'], { type: 'image/jpeg' });
let naturalSize = { width: 1000, height: 500 };

beforeEach(() => {
  drawImageArgs = [];
  toBlobResult = new Blob(['x'], { type: 'image/jpeg' });
  naturalSize = { width: 1000, height: 500 };

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: (...args: unknown[]) => { drawImageArgs = args; },
  } as unknown as CanvasRenderingContext2D);

  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    function (this: HTMLCanvasElement, cb: BlobCallback) { cb(toBlobResult); },
  );

  // FileReader in jsdom works, but Image never fires onload. Force it.
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 0;
    naturalHeight = 0;
    set src(_v: string) {
      this.naturalWidth = naturalSize.width;
      this.naturalHeight = naturalSize.height;
      queueMicrotask(() => this.onload?.());
    }
  });
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function fakeFile(name = 'photo.png', type = 'image/png') {
  return new File(['bytes'], name, { type });
}

describe('cropResize', () => {
  it('draws the requested crop at its natural size without upscaling', async () => {
    await cropResize(fakeFile(), { x: 100, y: 20, width: 400, height: 400 }, { width: 512, height: 512 });
    expect(drawImageArgs.slice(1)).toEqual([100, 20, 400, 400, 0, 0, 400, 400]);
  });

  it('returns a File named after the original with a .jpg extension', async () => {
    const out = await cropResize(fakeFile('My Photo.png'), { x: 0, y: 0, width: 10, height: 10 }, { width: 10, height: 10 });
    expect(out).toBeInstanceOf(File);
    expect(out.name).toBe('My Photo.jpg');
    expect(out.type).toBe('image/jpeg');
  });

  it('throws instead of returning the original when the canvas yields nothing', async () => {
    toBlobResult = null;
    await expect(
      cropResize(fakeFile(), { x: 0, y: 0, width: 10, height: 10 }, { width: 10, height: 10 }),
    ).rejects.toThrow(/could not process/i);
  });

  it('throws when the image has no dimensions', async () => {
    naturalSize = { width: 0, height: 0 };
    await expect(
      cropResize(fakeFile(), { x: 0, y: 0, width: 10, height: 10 }, { width: 10, height: 10 }),
    ).rejects.toThrow(/empty/i);
  });
});

// ---------------------------------------------------------------------------
// fitResize validates the default full-frame selection and preserves its bytes.
// ---------------------------------------------------------------------------
describe('fitResize', () => {
  it('returns the original file untouched when it already fits', async () => {
    naturalSize = { width: 1000, height: 500 };
    const original = fakeFile('group.png', 'image/png');

    const out = await fitResize(original, 1600);

    // Same File object — no decode-and-re-encode, so a PNG stays a PNG and the
    // bytes the user picked are the bytes that get uploaded.
    expect(out).toBe(original);
    expect(drawImageArgs).toEqual([]);
  });

  it('preserves the original bytes even for large images', async () => {
    naturalSize = { width: 4000, height: 3000 };
    const original = fakeFile('large.png', 'image/png');
    expect(await fitResize(original, 1600)).toBe(original);
    expect(drawImageArgs).toEqual([]);
  });

  it('throws when the image has no dimensions', async () => {
    naturalSize = { width: 0, height: 0 };

    await expect(fitResize(fakeFile(), 512)).rejects.toThrow(/empty/i);
  });
});


describe("original upload provenance", () => {
  it("keeps the first original and composes crop coordinates across successive edits", async () => {
    const original = fakeFile("original.png");
    const first = await cropResize(original, {x: 100, y: 20, width: 400, height: 400}, {width: 400, height: 400});
    const second = await cropResize(first, {x: 20, y: 30, width: 100, height: 100}, {width: 100, height: 100});
    expect(imageUploadSource(second)).toEqual({original, crop: {left: 120, top: 50, width: 100, height: 100}});
    const form = new FormData();
    appendImageUpload(form, "avatar", second);
    expect((form.get("avatar") as File).name).toBe("original.png");
    expect(JSON.parse(String(form.get("avatarCrops")))).toEqual([{left: 120, top: 50, width: 100, height: 100}]);
  });
});
