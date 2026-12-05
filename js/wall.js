// The page background: the same painted drywall as the intro, lit by a lamp at the top left and dark toward the edges.
import { wallCanvas } from './textures.js';

export function initWall(canvas) {
  const src = wallCanvas();
  const g = canvas.getContext('2d');
  function draw() {
    const dpr = Math.min(devicePixelRatio, 1.5), w = innerWidth, h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const k = Math.max(1, w / src.width, h / src.height) * dpr; // never smaller than 1:1, so the stipple keeps its grain
    g.drawImage(src, 0, 0, canvas.width / k, canvas.height / k, 0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = 'multiply';
    const lamp = g.createRadialGradient(canvas.width * 0.18, -canvas.height * 0.05, 0, canvas.width * 0.18, -canvas.height * 0.05, Math.hypot(canvas.width, canvas.height) * 0.95);
    lamp.addColorStop(0, 'rgb(150,145,135)'); lamp.addColorStop(0.5, 'rgb(98,95,89)'); lamp.addColorStop(1, 'rgb(46,45,43)');
    g.fillStyle = lamp; g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = 'source-over';
  }
  let queued = 0;
  addEventListener('resize', () => { clearTimeout(queued); queued = setTimeout(draw, 150); });
  draw();
}
