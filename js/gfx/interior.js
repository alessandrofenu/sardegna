// The inside of a village house: fireplace, bed with a woven blanket, carved cassapanca, loom. 192x96 px.
import { makeCanvas, rect, px, speckle } from './pixel.js';
import { mulberry32 } from '../util/rng.js';

const INK = '#2b1d14';

export function drawInterior(canvas, seed, time = 0) {
  const W = 192, H = 96;
  if (!canvas.__base || canvas.__seed !== seed) {
    const [c, g] = makeCanvas(W, H);
    const r = mulberry32(seed);
    // whitewashed wall with a stone base, wooden ceiling beams
    rect(g, 0, 0, W, 62, '#efe6d2'); speckle(g, r, 260, ['#e2d8c2', '#f6efe0'], 0, 8, W, 50);
    rect(g, 0, 0, W, 8, '#5a3a22'); for (let x = 6; x < W; x += 22) rect(g, x, 0, 6, 10, '#3e2614');
    rect(g, 0, 50, W, 12, '#a89a86'); for (let x = 0; x < W; x += 12) { rect(g, x, 50, 1, 12, '#857868'); rect(g, x + 6, 56, 1, 6, '#857868'); } rect(g, 0, 56, W, 1, '#857868');
    // terracotta floor
    rect(g, 0, 62, W, H - 62, '#b8643a');
    for (let y = 62; y < H; y += 6) { rect(g, 0, y, W, 1, '#8a4426'); for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) rect(g, x, y, 1, 6, '#8a4426'); }
    speckle(g, r, 120, ['#c87a4a', '#a8582e'], 0, 63, W, H - 63);
    // window with light
    rect(g, 82, 14, 26, 22, INK); rect(g, 84, 16, 22, 18, '#9ad0ee'); rect(g, 94, 16, 2, 18, '#5a3a22'); rect(g, 84, 24, 22, 2, '#5a3a22');
    rect(g, 80, 36, 30, 3, '#d8cbb2'); px(g, 86, 34, '#d83a3a'); px(g, 88, 33, '#e85a6a'); px(g, 100, 34, '#d83a3a'); rect(g, 85, 35, 18, 1, '#4a8a3a');
    // fireplace (su forredu) on the left
    rect(g, 6, 18, 42, 44, INK); rect(g, 8, 20, 38, 40, '#cfc4b0'); rect(g, 4, 16, 46, 5, '#6a5a48');
    rect(g, 14, 32, 26, 28, '#2a2220'); rect(g, 16, 34, 22, 26, '#1a1412');
    rect(g, 18, 54, 18, 3, '#5a3a22'); rect(g, 20, 52, 14, 2, '#7a4a2a');
    // hanging copper pot
    rect(g, 26, 34, 1, 8, '#4a4a4a'); rect(g, 22, 42, 9, 6, INK); rect(g, 23, 43, 7, 4, '#c87a3a');
    // bed with a woven blanket (black, red and white geometric pattern)
    rect(g, 120, 42, 66, 30, INK); rect(g, 122, 40, 8, 8, INK); rect(g, 123, 41, 6, 6, '#8a5a2e');
    rect(g, 122, 46, 62, 10, '#f4eedc');
    for (let x = 122; x < 184; x++) for (let y = 50; y < 70; y++) {
      const k = ((x - 122) % 12), m = ((y - 50) % 10);
      let col = '#8a1e1a';
      if (Math.abs(k - 6) + Math.abs(m - 5) < 4) col = (Math.abs(k - 6) + Math.abs(m - 5)) % 2 ? '#f4eedc' : '#1e1612';
      px(g, x, y, col);
    }
    rect(g, 122, 69, 62, 1, '#5a1210'); rect(g, 124, 70, 3, 6, INK); rect(g, 179, 70, 3, 6, INK);
    // carved cassapanca in front of the window
    rect(g, 64, 60, 62, 26, INK); rect(g, 66, 62, 58, 22, '#8a5a2e'); rect(g, 66, 62, 58, 4, '#a8763e');
    for (let k = 0; k < 4; k++) {
      const x = 70 + k * 14;
      rect(g, x, 68, 10, 12, '#6a4222');
      px(g, x + 5, 70, '#c8945e'); px(g, x + 4, 71, '#c8945e'); px(g, x + 6, 71, '#c8945e'); px(g, x + 3, 72, '#c8945e'); px(g, x + 7, 72, '#c8945e');
      px(g, x + 5, 74, '#c8945e'); rect(g, x + 4, 76, 3, 1, '#c8945e'); px(g, x + 5, 78, '#c8945e');
    }
    rect(g, 93, 66, 4, 3, '#e8b030');
    // a small loom by the wall
    rect(g, 52, 24, 2, 38, '#5a3a22'); rect(g, 74, 24, 2, 38, '#5a3a22'); rect(g, 50, 24, 28, 3, '#5a3a22');
    for (let x = 55; x < 74; x += 2) rect(g, x, 27, 1, 18, '#d8ccb0');
    rect(g, 54, 38, 20, 8, '#3a5a8a'); for (let x = 54; x < 74; x += 4) rect(g, x, 40, 2, 3, '#f2c14e');
    // a braid of chili peppers and a basket
    for (let y = 10; y < 30; y += 3) { px(g, 114, y, '#c8301a'); px(g, 115, y + 1, '#e84a2a'); }
    rect(g, 104, 76, 12, 8, INK); rect(g, 105, 77, 10, 6, '#d8b070');
    canvas.__base = c; canvas.__seed = seed;
  }
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(canvas.__base, 0, 0, canvas.width, canvas.height);
  // flickering fire
  const s = canvas.width / W;
  const f = Math.floor(time * 8);
  const flames = [[22, 50, 4, 5], [27, 47, 5, 8], [32, 49, 4, 6]];
  flames.forEach(([x, y, w, h], k) => {
    const hh = h - ((f + k) % 3);
    g.fillStyle = '#e8501a'; g.fillRect(x * s, (y + h - hh) * s, w * s, hh * s);
    g.fillStyle = '#f8c040'; g.fillRect((x + 1) * s, (y + h - hh + 2) * s, (w - 2) * s, Math.max(1, hh - 2) * s);
  });
}
