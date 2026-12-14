// 16x16 pixel icons: foods, coin, bag, hunger. Cached as canvases (and data URLs for the DOM).
import { makeCanvas, rect, px } from './pixel.js';

const O = '#2b1d14';

function ell(g, cx, cy, rx, ry, col) {
  g.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.4)) ** 2)));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}

const DRAW = {
  carasau(g) {
    for (let k = 0; k < 3; k++) { ell(g, 8, 11 - k * 3, 7, 2, O); ell(g, 8, 10 - k * 3, 6, 1, k === 2 ? '#f0d79a' : '#dcb46a'); }
    px(g, 5, 4, '#b88a44'); px(g, 10, 5, '#b88a44');
  },
  pane(g) {
    ell(g, 8, 9, 7, 5, O); ell(g, 8, 9, 6, 4, '#c98b44'); ell(g, 7, 8, 4, 2, '#e0a85c');
    for (const x of [5, 8, 11]) { px(g, x, 7, '#8a5626'); px(g, x - 1, 8, '#8a5626'); }
  },
  dolce(g) {
    ell(g, 8, 10, 7, 4, O); ell(g, 8, 10, 6, 3, '#e8b860'); ell(g, 8, 9, 4, 1, '#f4d488');
    rect(g, 6, 6, 1, 4, '#c8781a'); rect(g, 10, 5, 1, 4, '#c8781a'); px(g, 8, 8, '#c8781a');
  },
  biscotto(g) {
    for (const [x, y] of [[5, 7], [10, 6], [7, 11]]) { ell(g, x, y, 3, 2, O); ell(g, x, y, 2, 1, '#d8a860'); px(g, x, y, '#6a3a2a'); }
  },
  formaggio(g) {
    rect(g, 2, 7, 12, 7, O); rect(g, 3, 8, 10, 5, '#f0dc9a'); rect(g, 3, 8, 10, 1, '#fff0c0');
    rect(g, 2, 5, 12, 3, O); rect(g, 3, 6, 10, 1, '#c8a050');
    px(g, 6, 10, '#d8bc70'); px(g, 10, 11, '#d8bc70');
  },
  salume(g) {
    for (let k = 0; k < 10; k++) { const x = 3 + k, y = 10 - Math.round(Math.sin(k / 3) * 3); rect(g, x - 1, y - 2, 3, 5, O); }
    for (let k = 0; k < 10; k++) { const x = 3 + k, y = 10 - Math.round(Math.sin(k / 3) * 3); rect(g, x, y - 1, 1, 3, '#9a3a2a'); px(g, x, y - 1, '#c8604a'); }
    px(g, 6, 9, '#f0d0c0'); px(g, 9, 7, '#f0d0c0');
  },
  pesce(g) {
    ell(g, 7, 8, 5, 3, O); ell(g, 7, 8, 4, 2, '#8ab0c8'); ell(g, 7, 7, 3, 1, '#c8e0f0');
    rect(g, 11, 6, 1, 5, O); rect(g, 12, 5, 2, 7, O); rect(g, 12, 6, 1, 5, '#6a90a8');
    px(g, 4, 7, O);
  },
  frutta(g) {
    ell(g, 8, 9, 5, 5, O); ell(g, 8, 9, 4, 4, '#e88a20'); ell(g, 7, 8, 2, 2, '#f8b050');
    rect(g, 8, 3, 1, 2, '#5a3a1e'); rect(g, 9, 3, 3, 2, '#4a8a3a');
  },
  piatto(g) {
    ell(g, 8, 10, 7, 4, O); ell(g, 8, 10, 6, 3, '#f4f0e8'); ell(g, 8, 9, 4, 2, '#e8b040');
    for (const [x, y] of [[6, 9], [9, 8], [10, 10], [7, 10]]) px(g, x, y, '#b8322a');
    px(g, 8, 8, '#4a8a3a');
  },
  arrosto(g) {
    rect(g, 1, 8, 14, 1, '#5a5a5a');
    ell(g, 8, 8, 5, 3, O); ell(g, 8, 8, 4, 2, '#b8682a'); ell(g, 7, 7, 2, 1, '#e0984a');
    for (const x of [3, 6, 9, 12]) { px(g, x, 13, '#e85a1a'); px(g, x, 12, '#f8c040'); }
  },
  coin(g) {
    ell(g, 8, 8, 6, 6, O); ell(g, 8, 8, 5, 5, '#e8b030'); ell(g, 7, 7, 3, 3, '#f8d870');
    rect(g, 8, 5, 1, 6, '#b8801a'); px(g, 6, 6, '#fff4c0');
  },
  bag(g) {
    ell(g, 8, 10, 6, 5, O); ell(g, 8, 10, 5, 4, '#8a5a2e'); ell(g, 7, 9, 3, 2, '#a8763e');
    rect(g, 6, 3, 4, 3, O); rect(g, 7, 4, 2, 2, '#8a5a2e');
    for (let x = 4; x <= 12; x += 2) px(g, x, 11, '#d8b060');
  },
};

const cache = {};
export function icon(name) {
  if (!cache[name]) {
    const [c, g] = makeCanvas(16, 16);
    (DRAW[name] || DRAW.pane)(g);
    cache[name] = c;
  }
  return cache[name];
}

const urls = {};
export function iconURL(name) {
  if (!urls[name]) urls[name] = icon(name).toDataURL();
  return urls[name];
}
