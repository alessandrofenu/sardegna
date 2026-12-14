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

function berries(g, dark, mid, hi) {
  rect(g, 7, 2, 1, 4, '#4a6a2a'); rect(g, 8, 3, 3, 2, '#5a8a3a');
  for (const [x, y] of [[5, 8], [9, 7], [7, 11], [11, 11], [4, 12]]) { ell(g, x, y, 2, 2, dark); ell(g, x, y, 1, 1, mid); px(g, x - 1, y - 1, hi); }
}

function stone(g, pal, spots) {
  g.fillStyle = pal[0];
  const pts = [[3, 6], [6, 3], [11, 3], [14, 7], [13, 13], [4, 14], [2, 10]];
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.closePath(); g.fill();
  g.fillStyle = pal[1];
  g.beginPath(); g.moveTo(4, 6.5); g.lineTo(6.5, 4.2); g.lineTo(10.8, 4.2); g.lineTo(13, 7.5); g.lineTo(12.2, 12.2); g.lineTo(4.6, 13); g.lineTo(3.2, 10); g.closePath(); g.fill();
  rect(g, 6, 5, 5, 2, pal[2]); rect(g, 7, 5, 2, 1, pal[3]); rect(g, 5, 7, 2, 2, pal[2]);
  const sp = [[9, 9], [6, 11], [11, 7], [8, 12], [12, 10]];
  sp.forEach(([x, y], k) => px(g, x, y, spots[k % spots.length]));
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
  // ---------- v0.5: gathered goods
  acorn(g) {
    for (const [x, y] of [[6, 9], [10, 8]]) {
      ell(g, x, y + 1, 3, 3, O); ell(g, x, y + 1, 2, 2, '#b8863a'); px(g, x - 1, y + 1, '#d8a85a');
      rect(g, x - 3, y - 2, 7, 3, O); rect(g, x - 2, y - 1, 5, 1, '#7a5a2a'); px(g, x, y - 3, O);
    }
  },
  mushroom(g) {
    rect(g, 6, 8, 4, 6, O); rect(g, 7, 8, 2, 5, '#efe6cf');
    ell(g, 8, 7, 6, 3, O); ell(g, 8, 6, 5, 2, '#8a4a22'); ell(g, 7, 5, 2, 1, '#b86a3a');
  },
  cork(g) {
    rect(g, 2, 4, 12, 9, O); rect(g, 3, 5, 10, 7, '#c89a62');
    for (const [x, y] of [[4, 6], [8, 7], [11, 6], [6, 10], [10, 10], [5, 8]]) px(g, x, y, '#8a5a2e');
    rect(g, 3, 5, 10, 1, '#b5562f'); rect(g, 3, 11, 10, 1, '#a8804c');
  },
  pinecone(g) {
    ell(g, 8, 9, 4, 5, O);
    for (let y = 5; y <= 13; y++) for (let x = 5; x <= 11; x++) if ((x - 8) ** 2 / 12 + (y - 9) ** 2 / 22 < 1) px(g, x, y, (x + y) % 3 ? '#8a5a2e' : '#c08a4a');
    rect(g, 8, 2, 1, 3, '#5a3a1e');
  },
  leaf(g) {
    rect(g, 7, 9, 2, 6, '#6a4a2a');
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1.08 + k * 0.14); for (let t = 1; t < 7; t++) px(g, Math.round(8 + Math.cos(a) * t), Math.round(9 + Math.sin(a) * t), k % 2 ? '#3f7a32' : '#5f9a42'); }
  },
  berries_blue(g) { berries(g, '#2a2a5a', '#4a4a8a', '#8a8ac8'); },
  berries_red(g) { berries(g, '#8a1a12', '#d8402a', '#f8a070'); },
  berries_dark(g) { berries(g, '#3a1a2a', '#6a2a3a', '#a85a6a'); },
  olive(g) {
    rect(g, 3, 4, 10, 1, '#6a4a2a');
    for (const [x, y] of [[5, 8], [9, 7], [11, 10], [7, 11]]) { ell(g, x, y, 2, 3, O); ell(g, x, y, 1, 2, '#4a5a22'); px(g, x - 1, y - 1, '#8a9a4a'); }
    for (const [x, y] of [[4, 5], [12, 5]]) { rect(g, x - 2, y, 4, 2, '#5a7a4a'); }
  },
  fig(g) {
    ell(g, 8, 9, 5, 5, O); ell(g, 8, 9, 4, 4, '#c8406a'); ell(g, 7, 8, 2, 2, '#e8789a');
    rect(g, 7, 3, 3, 2, '#5a8a3a');
    for (const [x, y] of [[5, 7], [10, 7], [6, 11], [11, 10], [8, 12]]) px(g, x, y, '#f8e0a0');
  },
  stone_granite(g) { stone(g, ['#5a5450', '#b8aca6', '#d8ccc4', '#e8dcd4'], ['#2a2420', '#f0a8a0']); },
  stone_basalt(g) { stone(g, ['#1e1e22', '#4a4a50', '#62626a', '#7a7a84'], ['#2e2e34']); },
  stone_trachyte(g) { stone(g, ['#5a2a1e', '#a85a3e', '#c87a5a', '#d89a7a'], ['#e8c040', '#7a3a2a']); },
  stone_lime(g) { stone(g, ['#8a8478', '#dcd6c8', '#ece8dc', '#fbf8ee'], ['#b8b0a0']); },
  obsidian(g) {
    g.fillStyle = O;
    const pts = [[8, 2], [13, 7], [11, 13], [4, 13], [3, 7]];
    g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.closePath(); g.fill();
    g.fillStyle = '#1a1a22'; g.beginPath(); g.moveTo(8, 3.5); g.lineTo(12, 7.5); g.lineTo(10.5, 12); g.lineTo(4.8, 12); g.lineTo(4.2, 7.5); g.closePath(); g.fill();
    rect(g, 6, 5, 2, 1, '#8a8aa8'); rect(g, 5, 6, 1, 3, '#6a6a88'); px(g, 9, 6, '#c8c8e8');
  },
  galena(g) {
    for (const [x, y, s] of [[3, 7, 5], [8, 5, 5], [6, 10, 4], [11, 10, 3]]) { rect(g, x - 1, y - 1, s + 2, s + 2, O); rect(g, x, y, s, s, '#7a8088'); rect(g, x, y, s, 1, '#c8d0d8'); rect(g, x, y, 1, s, '#a8b0b8'); }
  },
  silver(g) {
    ell(g, 8, 9, 6, 4, O); ell(g, 8, 9, 5, 3, '#a8b0b8'); ell(g, 7, 8, 3, 1, '#e8eef4'); px(g, 10, 10, '#78808a'); px(g, 5, 10, '#78808a');
    px(g, 12, 4, '#ffffff'); px(g, 11, 4, '#e8eef4'); px(g, 12, 3, '#e8eef4');
  },
  quartz(g) {
    for (const [x, h] of [[5, 7], [8, 10], [11, 6]]) {
      rect(g, x - 2, 14 - h, 4, h, O); rect(g, x - 1, 15 - h, 2, h - 2, '#e8f4fc'); px(g, x - 1, 15 - h, '#ffffff'); rect(g, x, 16 - h, 1, h - 3, '#b8d8ec');
    }
    rect(g, 2, 13, 12, 2, '#8a8478');
  },
  wool(g) {
    for (const [x, y, r] of [[6, 9, 4], [10, 8, 4], [8, 11, 4], [9, 6, 3]]) ell(g, x, y, r + 1, r, O);
    for (const [x, y, r] of [[6, 9, 3], [10, 8, 3], [8, 11, 3], [9, 6, 2]]) ell(g, x, y, r, r - 1, '#f4eedc');
    px(g, 7, 8, '#ffffff'); px(g, 10, 6, '#ffffff'); px(g, 9, 11, '#d8ccb0');
  },
  milk(g) {
    rect(g, 4, 4, 8, 11, O); rect(g, 5, 5, 6, 9, '#f8f6ee'); rect(g, 5, 5, 6, 2, '#b8d0e0');
    rect(g, 3, 3, 10, 2, O); rect(g, 4, 3, 8, 1, '#8a6a4a'); rect(g, 6, 8, 1, 4, '#ffffff');
  },
  egg(g) {
    for (const [x, y] of [[6, 9], [10, 10]]) { ell(g, x, y, 3, 4, O); ell(g, x, y, 2, 3, '#f4e8d0'); px(g, x - 1, y - 2, '#ffffff'); }
    rect(g, 2, 13, 12, 2, '#c89a52');
  },
  // ---------- tools
  basket(g) {
    rect(g, 2, 7, 12, 7, O); rect(g, 3, 8, 10, 5, '#d8b070');
    for (let x = 3; x < 13; x += 2) rect(g, x, 8, 1, 5, '#b08848');
    rect(g, 3, 10, 10, 1, '#8a6a3a');
    for (let x = 4; x <= 11; x++) { const y = 7 - Math.round(Math.sin(((x - 4) / 7) * Math.PI) * 5); px(g, x, y, O); px(g, x, y + 1, '#b08848'); }
  },
  billhook(g) {
    rect(g, 3, 9, 2, 6, O); rect(g, 3, 10, 1, 4, '#8a5a2e');
    rect(g, 4, 4, 2, 6, O); rect(g, 4, 5, 1, 4, '#c8ccd4');
    for (const [x, y] of [[6, 3], [7, 3], [8, 4], [9, 5], [9, 6], [8, 7]]) { px(g, x, y, O); px(g, x, y + 1, '#c8ccd4'); }
  },
  pick(g) {
    for (let k = 0; k < 10; k++) { px(g, 4 + k, 13 - k, O); px(g, 5 + k, 13 - k, '#8a5a2e'); }
    for (let k = 0; k < 11; k++) { const y = 4 + Math.round(Math.abs(k - 5) * 0.5); px(g, 3 + k, y, O); px(g, 3 + k, y + 1, '#9aa0a8'); }
  },
  hammer(g) {
    for (let k = 0; k < 9; k++) { px(g, 4 + k, 14 - k, O); px(g, 5 + k, 14 - k, '#8a5a2e'); }
    rect(g, 7, 2, 8, 5, O); rect(g, 8, 3, 6, 3, '#7a8088'); rect(g, 8, 3, 6, 1, '#b8c0c8');
  },
  shears(g) {
    for (let k = 0; k < 8; k++) { px(g, 3 + k, 3 + k, O); px(g, 4 + k, 3 + k, '#c8ccd4'); px(g, 12 - k, 3 + k, O); px(g, 11 - k, 3 + k, '#a8acb4'); }
    rect(g, 4, 11, 8, 4, O); rect(g, 5, 12, 6, 2, '#8a5a2e');
  },
  bucket(g) {
    rect(g, 3, 6, 10, 9, O); rect(g, 4, 7, 8, 7, '#a8763e'); rect(g, 4, 9, 8, 1, '#5a5a5a'); rect(g, 4, 12, 8, 1, '#5a5a5a');
    for (let x = 4; x <= 11; x++) { const y = 6 - Math.round(Math.sin(((x - 4) / 7) * Math.PI) * 4); px(g, x, y, O); }
    rect(g, 5, 7, 6, 1, '#f4f0e8');
  },
  // ---------- ui
  pack(g) {
    rect(g, 3, 4, 10, 11, O); rect(g, 4, 5, 8, 9, '#7a5a2e'); rect(g, 4, 5, 8, 3, '#9a7240');
    rect(g, 6, 2, 4, 3, O); rect(g, 7, 3, 2, 1, '#9a7240');
    rect(g, 7, 8, 2, 2, '#d8b060'); rect(g, 4, 11, 8, 1, '#5a3e1e');
  },
  house(g) {
    for (let k = 0; k < 7; k++) rect(g, 7 - k, 2 + k, 2 + k * 2, 1, k === 0 ? O : '#c05e36');
    rect(g, 1, 8, 14, 1, O);
    rect(g, 3, 9, 10, 6, O); rect(g, 4, 9, 8, 5, '#f1eadb'); rect(g, 7, 10, 2, 4, '#6b4528'); rect(g, 5, 10, 1, 2, '#3a6a9a'); rect(g, 10, 10, 1, 2, '#3a6a9a');
  },
  emporio(g) {
    rect(g, 7, 2, 2, 11, O); rect(g, 2, 3, 12, 1, O);
    for (const x of [3, 12]) { rect(g, x - 1, 4, 1, 4, '#8a8a8a'); }
    ell(g, 3, 9, 3, 1, O); ell(g, 3, 9, 2, 0, '#e8b030'); ell(g, 12, 9, 3, 1, O); ell(g, 12, 9, 2, 0, '#e8b030');
    rect(g, 4, 13, 8, 2, O);
  },
  mestieri(g) {
    for (let k = 0; k < 10; k++) { px(g, 3 + k, 13 - k, O); px(g, 3 + k, 12 - k, '#8a5a2e'); px(g, 12 - k, 13 - k, O); px(g, 12 - k, 12 - k, '#8a5a2e'); }
    rect(g, 1, 2, 5, 3, O); rect(g, 2, 3, 3, 1, '#9aa0a8'); rect(g, 10, 2, 5, 3, O); rect(g, 11, 3, 3, 1, '#c8ccd4');
  },
  chest(g) {
    rect(g, 1, 5, 14, 10, O); rect(g, 2, 6, 12, 8, '#8a5a2e'); rect(g, 2, 6, 12, 3, '#a8763e');
    rect(g, 2, 9, 12, 1, O); rect(g, 7, 8, 2, 3, '#e8b030');
    for (const x of [4, 11]) rect(g, x, 6, 1, 8, '#5a3a1e');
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
