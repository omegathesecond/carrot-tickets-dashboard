/**
 * Client-side image preparation: validate whole images without changing their
 * bytes, or encode an explicitly selected crop.
 *
 *  - `fitResize` — the DEFAULT. Keeps the original file and whole frame.
 *  - `cropResize` — opt-in, for when the user chooses a fixed ratio (and
 *    always, on the circular avatar/logo surfaces).
 */

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read the selected image'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file does not look like an image'));
    img.src = src;
  });
}

export type CropRect = { x: number; y: number; width: number; height: number };
export type ImageUploadCrop = { left: number; top: number; width: number; height: number };
const imageSources = new WeakMap<Blob, { original: Blob; crop: ImageUploadCrop }>();
/** Original bytes and crop geometry travel together; the prepared file is only a preview. */
export function imageUploadSource(file: Blob): { original: Blob; crop?: ImageUploadCrop } {
  return imageSources.get(file) ?? { original: file };
}
/** Multipart upload callers send the original, with per-field crop geometry. */
export function appendImageUpload(form: FormData, field: string, file: Blob, filename?: string): void {
  const source = imageUploadSource(file);
  const name = source.original instanceof File ? source.original.name : filename || "image";
  form.append(field, source.original, name);
  const key = `${field}Crops`;
  const prior = form.get(key);
  const crops: Array<ImageUploadCrop | null> = prior ? JSON.parse(String(prior)) : [];
  crops.push(source.crop ?? null);
  form.set(key, JSON.stringify(crops));
}


/**
 * Shared tail of both paths: run `draw` against a `width`x`height` canvas and
 * encode the result as a JPEG File.
 *
 * Throws with a user-facing message rather than falling back to the original
 * file: a silent fallback would upload an unprocessed image while the UI
 * claimed it had been processed (CLAUDE.md).
 */
async function encodeCanvas(
  file: File,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, img: HTMLImageElement) => void,
  img: HTMLImageElement,
  quality: number,
): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process the image on this device');
  draw(ctx, img);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality),
  );
  if (!blob) throw new Error('Could not process the image');

  const base = file.name.replace(/\.[^./\\]+$/, '') || 'image';
  return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
}

/** Decode a picked file, rejecting anything with no usable dimensions. */
async function decode(file: File): Promise<HTMLImageElement> {
  const img = await loadImage(await readAsDataURL(file));
  if (!img.naturalWidth || !img.naturalHeight) throw new Error('That image appears to be empty');
  return img;
}

/** Validate the whole image and retain its original bytes for upload. */
export async function fitResize(file: File, _maxEdge: number): Promise<File> {
  await decode(file);
  return file;
}

/**
 * Draw `rect` (in source-image pixels) at its natural resolution into a JPEG.
 * Returns a File — not a bare Blob — so callers that read `.name` (e.g.
 * CreateEventModal's preview keys) keep working, and every Blob-typed upload
 * helper still accepts it.
 *
 * Only reached when the user explicitly chose to crop, or on the circular
 * avatar/brand-logo surfaces where a fixed square is the only possible frame.
 */
export async function cropResize(
  file: File,
  rect: CropRect,
  _out: { width: number; height: number },
  quality = 0.95,
): Promise<File> {
  const img = await decode(file);
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const prepared = await encodeCanvas(
    file,
    width,
    height,
    (ctx, i) => ctx.drawImage(i, rect.x, rect.y, rect.width, rect.height, 0, 0, width, height),
    img,
    quality,
  );
  const previous = imageUploadSource(file);
  imageSources.set(prepared, {original: previous.original, crop: {
    left: (previous.crop?.left ?? 0) + Math.round(rect.x),
    top: (previous.crop?.top ?? 0) + Math.round(rect.y), width, height,
  }});
  return prepared;
}
