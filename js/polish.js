// Small, quiet interactions: elements fade in as they scroll into view, cards follow the pointer with a soft glow,
// and score numbers count up. All of it is skipped for people who prefer reduced motion.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initPolish() {
  const items = document.querySelectorAll('.reveal');
  if (reduced() || !('IntersectionObserver' in window)) items.forEach((el) => el.classList.add('in'));
  else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { threshold: 0.15 });
    items.forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 90}ms`); io.observe(el); });
  }
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.feature, .card, .metric, .panel');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--gx', `${e.clientX - r.left}px`);
    card.style.setProperty('--gy', `${e.clientY - r.top}px`);
  });
}

// Count a number up to its final value. The final value is always written, even if the element is replaced meanwhile.
export function countUp(el, target, ms = 700) {
  el.textContent = String(target);
  if (reduced() || target <= 0) return;
  const t0 = performance.now();
  const step = (now) => {
    const f = Math.min(1, (now - t0) / ms);
    el.textContent = String(Math.round(target * (1 - Math.pow(1 - f, 3))));
    if (f < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
