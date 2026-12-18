import { useCallback, useEffect, useState } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import Cropper from 'react-easy-crop';
import { Crop, Loader2, Maximize2 } from 'lucide-react';
import { cropResize, fitResize, type CropRect } from '@/lib/image';
import { CROP_PRESETS, alwaysCrops, maxEdgeFor, outputSizeFor, type CropPresetKey } from '@/lib/cropPresets';

interface ImageCropperDialogProps {
  /** The picked file. Rendering starts as soon as this is non-null. */
  file: File;
  /** Which surface this is for — decides the locked aspect, the output size,
   *  and (via `alwaysCrops`) whether cropping can be skipped at all. */
  preset: CropPresetKey;
  onCancel: () => void;
  onCropped: (file: File) => void;
}

/**
 * Framing step between a file input and its upload. Owns no upload logic: it
 * takes the picked File and hands back a processed one.
 *
 * ## Cropping is OPT-IN
 *
 * It opens on the WHOLE picture and only crops if the user asks — the
 * Instagram model. The version before this locked every surface to a preset
 * ratio, so a group photo picked for a post was cut down to a 9:16 slice of
 * its centre *before upload*: the people on the edges were destroyed in the
 * file, not merely hidden by the frame. The two modes are:
 *
 *  - `original` (default) — `fitResize` keeps the original file and its
 *    aspect ratio. The display side letterboxes it (`object-contain`); the bars
 *    are never baked into the file, so square grid thumbnails stay clean.
 *  - `crop` — today's locked-ratio pan/zoom, unchanged.
 *
 * `alwaysCrops(preset)` forces `crop` and hides the toggle for `avatar` and
 * `brandLogo`: those render inside `rounded-full`, where a non-square photo
 * can only ever be letterboxed into visible dead space inside the circle.
 *
 * On failure it surfaces the message and stays open rather than passing the
 * original through — an unprocessed upload presented as a successful one is
 * exactly the silent fallback CLAUDE.md forbids.
 *
 * ## Why this renders as its own Radix `Dialog` rather than a bare portal
 *
 * Four of the eight call sites open this while a Radix modal `Dialog` is
 * already open underneath (UsernameEditor, CreateEventModal x2, and
 * EventPage -> EventMediaTab -> ComposerSheet -> CaptureScreen). Two
 * earlier attempts tried to live *beside* that dialog instead of *under* it,
 * and each one broke on a different containment model:
 *
 *  1. A plain `createPortal` to document.body was completely inert. Radix's
 *     modal content sets `document.body.style.pointerEvents = 'none'`, and
 *     `pointer-events` inherits — pan, zoom, Cancel and "Use photo" all ate
 *     nothing. That is *CSS/DOM* containment.
 *  2. Adding `pointer-events-auto` restored input but made things worse:
 *     Radix's `DismissableLayer` decides what counts as an "outside"
 *     interaction by *REACT-TREE* containment, not DOM containment. It flips
 *     `isPointerInsideReactTreeRef` from an `onPointerDownCapture` on its own
 *     layer element, so only React descendants of `DialogContent` register as
 *     "inside". A portal moves the DOM but not the React tree — and this
 *     dialog is a React *sibling* of `DialogContent`, never a descendant. So
 *     the very first `pointerdown` here read as an outside interaction and
 *     dismissed the parent: mouse-panning the poster closed CreateEventModal
 *     mid-drag and its `reset()` wiped the half-filled form.
 *
 * Rendering as a nested `Dialog.Root` fixes both because it makes this a real
 * child *layer* rather than a bystander. `DismissableLayerContext` has no
 * Provider — every layer in the app shares one module-level registry — so
 * mounting order alone establishes the nesting, regardless of React position:
 *
 *  - `pointer-events`: our layer is the highest with outside pointer events
 *    disabled, so Radix puts `pointerEvents: 'auto'` inline on it (and
 *    children inherit). No `pointer-events-auto` class needed.
 *  - dismissal: the parent layer's `isPointerEventsEnabled` goes false the
 *    moment we mount, so its `onPointerDownOutside` short-circuits before
 *    `onDismiss` — the parent cannot be dismissed by anything happening in
 *    here, on the pointer path OR the deferred touch `click` path.
 *  - Escape: `useEscapeKeydown` fires on every layer, but each one bails
 *    unless it is the highest, so Escape reaches this crop step and stops.
 *  - focus: `FocusScope` keeps a stack and pauses the parent scope when ours
 *    mounts. The parent's `handleFocusIn` uses *DOM* containment, so under a
 *    bare portal it yanked focus back out of here and the Zoom slider could
 *    not be operated by keyboard. Paused, it leaves us alone.
 *  - screen readers: our own `hideOthers()` runs after the parent's and keeps
 *    this subtree visible while hiding everything else, instead of us being
 *    the thing marked `aria-hidden`.
 *
 * `onInteractOutside` is prevented outright: this dialog is full-screen, so
 * there is no meaningful "outside" to click — only Escape and the two buttons
 * may end the crop.
 *
 * Gesture containment still matters, and is unchanged: React portals bubble
 * SYNTHETIC events through the REACT tree, not the DOM tree, so a click in
 * here still reaches whatever React ancestor mounted it.
 * BrandEditProfileSheet relies on that directly — it mounts this dialog
 * inside its own stopPropagation panel specifically so a click here doesn't
 * bubble to the backdrop's onClick={onClose}. `Dialog.Portal` uses the same
 * `createPortal` underneath, so that still holds.
 */
export function ImageCropperDialog({ file, preset, onCancel, onCropped }: ImageCropperDialogProps) {
  const locked = alwaysCrops(preset);
  const [cropping, setCropping] = useState(locked);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<CropRect | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const onCropComplete = useCallback((_area: unknown, pixels: CropRect) => setArea(pixels), []);

  async function confirm() {
    // Only the crop path needs an area; the full-frame path has none to wait
    // for, which is why the button's disabled rule is mode-dependent too.
    if (cropping && !area) return;
    setError(null);
    setBusy(true);
    try {
      onCropped(
        cropping
          ? await cropResize(file, area!, outputSizeFor(preset))
          : await fitResize(file, maxEdgeFor(preset)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process the image');
    } finally {
      setBusy(false);
    }
  }

  return (
    <RadixDialog.Root
      open
      // The only routes to `false` are Escape and (prevented above) an
      // outside interaction. Mirrors the Cancel button: a no-op while a crop
      // is in flight, not merely visually disabled — an in-flight
      // cropResize() must not be raced by an unmount.
      onOpenChange={(next) => {
        if (!next && !busy) onCancel();
      }}
    >
      <RadixDialog.Portal>
        <RadixDialog.Content
          className="fixed inset-0 z-[200] flex flex-col bg-black focus:outline-none"
          aria-label="Crop photo"
          // No prose in here to describe it with; opting out silences Radix's
          // missing-Description warning rather than pointing at a dead id.
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <RadixDialog.Title className="sr-only">Crop photo</RadixDialog.Title>

          <div className="relative flex-1">
            {url && (cropping ? (
              <Cropper
                image={url}
                crop={crop}
                zoom={zoom}
                aspect={CROP_PRESETS[preset].aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            ) : (
              // The whole picture, letterboxed against a blurred copy of
              // itself — a preview of exactly what the feed will show, so the
              // user can see the bars before committing and reach for Crop if
              // they'd rather fill the frame.
              <div className="absolute inset-0 overflow-hidden" data-testid="full-frame-preview">
                <img src={url} alt="" aria-hidden
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
                <img src={url} alt="Selected photo"
                  className="relative h-full w-full object-contain" />
              </div>
            ))}

            {/* Instagram puts this toggle bottom-left over the image; hidden
                entirely on the circular surfaces, which have no second mode. */}
            {!locked && (
              <button
                type="button"
                onClick={() => setCropping((c) => !c)}
                disabled={busy}
                className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-2 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-black/75 disabled:opacity-60"
              >
                {cropping
                  ? <><Maximize2 className="h-4 w-4" /> Full photo</>
                  : <><Crop className="h-4 w-4" /> Crop</>}
              </button>
            )}
          </div>

          <div className="space-y-3 bg-background p-4">
            {error && <p className="text-sm text-destructive">{error}</p>}
            {cropping && (
              <label className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">Zoom</span>
                <input
                  type="range" min={1} max={3} step={0.01} value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom" className="w-full"
                />
              </label>
            )}
            <div className="flex gap-3">
              <button
                type="button" onClick={onCancel} disabled={busy}
                className="flex-1 rounded-full border border-input px-4 py-3 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button" onClick={confirm} disabled={busy || (cropping && !area)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Use photo
              </button>
            </div>
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
