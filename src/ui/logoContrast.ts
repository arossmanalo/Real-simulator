/**
 * Most team logos are drawn for a white page: dark lettering, sometimes a
 * white box. On the app's dark ground they vanish, so each logo is adjusted
 * once when it loads. A white box around it is cut out, and a logo that is
 * mostly dark has its dark parts turned light while its colours stay.
 */

/** A pixel this dark (0–1, perceived) counts as dark ink whatever its hue. */
const NEAR_BLACK = 0.12;
/** A greyish pixel this dark also counts, so dark grey lettering is caught but a deep blue is not. */
const DARK_GREY = 0.25;
const GREYISH = 0.35;
/** A logo is redrawn light when this share of its visible pixels is dark. */
const MOSTLY_DARK = 0.35;
/** A channel above this counts as part of a white background. */
const NEAR_WHITE = 225;
/** The light ink dark parts become: --text. */
const LIGHT = [0xf4, 0xf5, 0xf7] as const;
/** Longest side, in pixels, that a logo is redrawn at. */
const RENDER_SIZE = 480;

function brightness(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function isDarkInk(px: Uint8ClampedArray, i: number): boolean {
  const r = px[i] ?? 0;
  const g = px[i + 1] ?? 0;
  const b = px[i + 2] ?? 0;
  const level = brightness(r, g, b);
  if (level < NEAR_BLACK) return true;
  const max = Math.max(r, g, b);
  const saturation = max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
  return level < DARK_GREY && saturation < GREYISH;
}

function isNearWhite(px: Uint8ClampedArray, i: number): boolean {
  return (px[i + 3] ?? 0) > 200 && Math.min(px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0) > NEAR_WHITE;
}

/**
 * Adjusts RGBA pixels in place for a dark ground. Returns whether anything
 * changed, so an untouched logo can keep its original file.
 */
export function lightenForDarkGround(px: Uint8ClampedArray, width: number, height: number): boolean {
  let changed = false;
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((p) => p * 4);
  if (width > 0 && height > 0 && corners.every((i) => isNearWhite(px, i))) {
    for (let i = 0; i < px.length; i += 4) {
      if (isNearWhite(px, i)) {
        px[i + 3] = 0;
        changed = true;
      }
    }
  }

  let visible = 0;
  let dark = 0;
  for (let i = 0; i < px.length; i += 4) {
    if ((px[i + 3] ?? 0) < 32) continue;
    visible += 1;
    if (isDarkInk(px, i)) dark += 1;
  }
  if (visible === 0 || dark / visible < MOSTLY_DARK) return changed;

  for (let i = 0; i < px.length; i += 4) {
    if ((px[i + 3] ?? 0) === 0 || !isDarkInk(px, i)) continue;
    px[i] = LIGHT[0];
    px[i + 1] = LIGHT[1];
    px[i + 2] = LIGHT[2];
  }
  return true;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load the logo at ${url}.`));
    image.src = url;
  });
}

async function adjust(url: string): Promise<string> {
  const image = await loadImage(url);
  const natural = Math.max(image.naturalWidth, image.naturalHeight) || RENDER_SIZE;
  const scale = RENDER_SIZE / natural;
  const width = Math.max(1, Math.round((image.naturalWidth || RENDER_SIZE) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || RENDER_SIZE / 2) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return url;
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  if (!lightenForDarkGround(pixels.data, width, height)) return url;
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/png');
}

const adjusted = new Map<string, Promise<string>>();

/** The logo as it should be drawn on the dark ground; falls back to the original file if it cannot be read. */
export function logoForDarkGround(url: string): Promise<string> {
  let pending = adjusted.get(url);
  if (!pending) {
    // An unreadable image is still worth showing as it is.
    pending = adjust(url).catch(() => url);
    adjusted.set(url, pending);
  }
  return pending;
}
