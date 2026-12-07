// Before/after slider over the analysed photo: a line you drag across the image. Left of the line is the photo,
// right of it the "ideal" version drawn by a second overlay on top.
import { createOverlay } from './overlay.js';

const $ = (id) => document.getElementById(id);

export function initCompare() {
  const box = $('compare'), after = $('overlay-after'), line = $('compare-line');
  const parts = [after, line, $('compare-now'), $('compare-ideal')];
  const overlay = createOverlay(after);
  let dragging = false;

  function setSplit(pct) {
    const v = Math.max(0, Math.min(100, pct));
    box.style.setProperty('--split', `${v}%`);
    line.setAttribute('aria-valuenow', String(Math.round(v)));
  }
  const fromPointer = (e) => { const r = box.getBoundingClientRect(); setSplit(((e.clientX - r.left) / r.width) * 100); };

  box.addEventListener('pointerdown', (e) => {
    if (line.hidden) return;
    dragging = true;
    box.setPointerCapture(e.pointerId);
    fromPointer(e);
  });
  box.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
  box.addEventListener('pointerup', () => { dragging = false; });
  box.addEventListener('pointercancel', () => { dragging = false; });
  line.addEventListener('keydown', (e) => {
    const now = Number(line.getAttribute('aria-valuenow'));
    if (e.key === 'ArrowLeft') { setSplit(now - 5); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setSplit(now + 5); e.preventDefault(); }
  });
  setSplit(50);

  return {
    // `args` are the same as for the main overlay, with the warped photo and moved landmarks.
    show(args) {
      overlay.show(args, { animate: false });
      parts.forEach((el) => { el.hidden = false; });
      box.classList.add('comparing');
    },
    hide() {
      overlay.clear();
      parts.forEach((el) => { el.hidden = true; });
      box.classList.remove('comparing');
    },
  };
}
