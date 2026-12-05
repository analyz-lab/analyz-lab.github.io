// Upscaling for low-resolution photos: Lanczos-3 resampling followed by a light unsharp mask.
// This enlarges and sharpens; it cannot invent detail that is not in the photo. The maths works on plain RGBA bytes so it can be tested without a browser.
export const TARGET_SIDE = 2048;   // longest side after upscaling
export const MAX_SCALE = 4;
export const LOW_RES_SIDE = 1024;  // photos whose longest side is below this are offered the button
const SHARPEN = 0.55;

export const isLowRes = (w, h) => Math.max(w, h) < LOW_RES_SIDE;
export function upscaledSize(w, h) {
  const k = Math.min(MAX_SCALE, TARGET_SIDE / Math.max(w, h));
  return { width: Math.round(w * k), height: Math.round(h * k) };
}

const lanczos = (x) => (x === 0 ? 1 : Math.abs(x) >= 3 ? 0 : (3 * Math.sin(Math.PI * x) * Math.sin(Math.PI * x / 3)) / (Math.PI * Math.PI * x * x));

// For each output pixel: the first source pixel it reads and the normalised weights of the six source pixels around it.
function taps(srcLen, dstLen) {
  const scale = dstLen / srcLen;
  return Array.from({ length: dstLen }, (_, i) => {
    const centre = (i + 0.5) / scale - 0.5;
    const first = Math.floor(centre) - 2;
    const w = new Float32Array(6);
    let sum = 0;
    for (let k = 0; k < 6; k++) { w[k] = lanczos(first + k - centre); sum += w[k]; }
    for (let k = 0; k < 6; k++) w[k] /= sum;
    return { first, w };
  });
}
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function resizeX(src, sw, sh, dw) {
  const out = new Float32Array(dw * sh * 4), t = taps(sw, dw);
  for (let y = 0; y < sh; y++) for (let x = 0; x < dw; x++) {
    const { first, w } = t[x];
    for (let c = 0; c < 4; c++) {
      let acc = 0;
      for (let k = 0; k < 6; k++) acc += w[k] * src[(y * sw + clamp(first + k, 0, sw - 1)) * 4 + c];
      out[(y * dw + x) * 4 + c] = acc;
    }
  }
  return out;
}
function resizeY(src, w, sh, dh) {
  const out = new Float32Array(w * dh * 4), t = taps(sh, dh);
  for (let y = 0; y < dh; y++) {
    const { first, w: wt } = t[y];
    for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
      let acc = 0;
      for (let k = 0; k < 6; k++) acc += wt[k] * src[(clamp(first + k, 0, sh - 1) * w + x) * 4 + c];
      out[(y * w + x) * 4 + c] = acc;
    }
  }
  return out;
}
// sharpened = original + amount * (original - blurred), with a 1-2-1 blur. Colour channels only.
function unsharp(f, w, h, amount) {
  const tmp = new Float32Array(f.length), out = new Float32Array(f.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    const i = (y * w + x) * 4 + c;
    tmp[i] = (f[(y * w + Math.max(0, x - 1)) * 4 + c] + 2 * f[i] + f[(y * w + Math.min(w - 1, x + 1)) * 4 + c]) / 4;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    const i = (y * w + x) * 4 + c;
    const blur = (tmp[(Math.max(0, y - 1) * w + x) * 4 + c] + 2 * tmp[i] + tmp[(Math.min(h - 1, y + 1) * w + x) * 4 + c]) / 4;
    out[i] = f[i] + amount * (f[i] - blur);
  }
  for (let i = 3; i < f.length; i += 4) out[i] = f[i];
  return out;
}

// rgba: Uint8ClampedArray of sw*sh*4. Returns the enlarged image.
export function upscaleRgba(rgba, sw, sh) {
  const { width, height } = upscaledSize(sw, sh);
  const wide = resizeX(rgba, sw, sh, width);
  const big = resizeY(wide, width, sh, height);
  const data = new Uint8ClampedArray(unsharp(big, width, height, SHARPEN)); // rounds and clamps to 0-255
  return { data, width, height };
}

export async function upscaleBlob(blob) {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const src = document.createElement('canvas');
  src.width = bmp.width; src.height = bmp.height;
  const g = src.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  bmp.close();
  const { data, width, height } = upscaleRgba(g.getImageData(0, 0, src.width, src.height).data, src.width, src.height);
  const out = document.createElement('canvas');
  out.width = width; out.height = height;
  out.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
  return { blob: await new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.95)), width, height };
}
