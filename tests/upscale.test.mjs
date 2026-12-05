import assert from 'node:assert/strict';
import { upscaleRgba, upscaledSize, isLowRes, TARGET_SIDE, MAX_SCALE } from '../js/upscale.js';

assert.ok(isLowRes(640, 480) && isLowRes(1023, 300) && !isLowRes(1024, 768) && !isLowRes(4000, 3000));
assert.deepEqual(upscaledSize(1000, 500), { width: TARGET_SIDE, height: 1024 }, 'long side reaches the target');
assert.deepEqual(upscaledSize(100, 50), { width: 100 * MAX_SCALE, height: 50 * MAX_SCALE }, 'never more than the maximum scale');

const image = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), (y * w + x) * 4); return d; };

// A flat colour stays flat, opaque and the same colour.
const flat = upscaleRgba(image(20, 10, () => [90, 120, 200, 255]), 20, 10);
assert.equal(flat.width, 80); assert.equal(flat.height, 40);
for (let i = 0; i < flat.data.length; i += 4) assert.deepEqual([...flat.data.slice(i, i + 4)], [90, 120, 200, 255]);

// A horizontal ramp stays a ramp: no more than a small overshoot from the sharpening.
const ramp = upscaleRgba(image(16, 4, (x) => { const v = x * 16; return [v, v, v, 255]; }), 16, 4);
let worst = 0;
for (let x = 1; x < ramp.width; x++) worst = Math.max(worst, ramp.data[(x - 1) * 4] - ramp.data[x * 4]);
assert.ok(worst <= 6, `ramp is monotonic within sharpening overshoot (${worst})`);

// A black/white edge becomes sharper than a plain bilinear enlargement: the 10-90% transition is under two output pixels per source pixel.
const edge = upscaleRgba(image(16, 4, (x) => (x < 8 ? [0, 0, 0, 255] : [255, 255, 255, 255])), 16, 4);
const row = (x) => edge.data[x * 4];
const lo = [...Array(edge.width).keys()].find((x) => row(x) > 25), hi = [...Array(edge.width).keys()].find((x) => row(x) > 229);
assert.ok(hi - lo <= 8, `edge transition is narrow (${hi - lo} px)`);
assert.ok(row(0) === 0 && row(edge.width - 1) === 255, 'sharpening overshoot is clamped to the valid range');
console.log('upscale tests passed');
