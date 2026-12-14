// Procedural sprites for vegetation, rocks, houses, fountains and signs.
import { makeCanvas, rect, px, blob, speckle, shade } from './pixel.js';
import { mulberry32 } from '../util/rng.js';
import { O } from '../world/tiles.js';
import { icon } from './icons.js';

function shadow(g, cx, cy, rx, ry) {
  g.fillStyle = 'rgba(20,30,10,0.28)';
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}

function trunk(g, x, y, w, h, light, dark, outline) {
  rect(g, x - 1, y, w + 2, h, outline);
  rect(g, x, y, w, h - 1, light);
  rect(g, x + Math.ceil(w / 2), y, Math.floor(w / 2), h - 1, dark);
}

function oak(seed, leaf, bark) {
  const [c, g] = makeCanvas(16, 24);
  const r = mulberry32(seed);
  shadow(g, 8, 21, 6, 2);
  trunk(g, 6, 13, 4, 10, bark[0], bark[1], '#2e2116');
  blob(g, [{ x: 8, y: 7, rx: 7.6, ry: 6.6 }, { x: 4.5, y: 10.5, rx: 4.3, ry: 4 }, { x: 11.5, y: 10.5, rx: 4.3, ry: 4 }, { x: 8, y: 12, rx: 5, ry: 3.6 }], leaf, r, { w: 16, h: 24 });
  return c;
}

function pine(seed) {
  const [c, g] = makeCanvas(16, 26);
  const r = mulberry32(seed);
  shadow(g, 8, 23, 6, 2);
  trunk(g, 7, 8, 2, 17, '#8a5a3a', '#5e3d26', '#2e2116');
  px(g, 6, 12, '#2e2116'); px(g, 5, 11, '#5e3d26'); px(g, 10, 10, '#5e3d26');
  blob(g, [{ x: 8, y: 5, rx: 8, ry: 4.2 }, { x: 4, y: 6.5, rx: 4, ry: 3 }, { x: 12, y: 6.5, rx: 4, ry: 3 }],
    { outline: '#14301a', dark: '#24502c', mid: '#2f6535', light: '#3f7d40', hi: '#5a9650' }, r, { w: 16, h: 26 });
  return c;
}

function bush(seed, berries) {
  const [c, g] = makeCanvas(16, 14);
  const r = mulberry32(seed);
  shadow(g, 8, 12, 6, 1);
  blob(g, [{ x: 8, y: 8, rx: 7.5, ry: 5 }, { x: 5, y: 6, rx: 4, ry: 3.5 }, { x: 11, y: 6, rx: 4, ry: 3.5 }],
    { outline: '#1d3a17', dark: '#3a6a2a', mid: '#4a8034', light: '#5e9842', hi: '#78b055' }, r, { w: 16, h: 14 });
  if (berries) for (let k = 0; k < 4; k++) px(g, 3 + Math.floor(r() * 10), 4 + Math.floor(r() * 6), '#c0302a');
  return c;
}

function boulder(seed) {
  const [c, g] = makeCanvas(16, 15);
  const r = mulberry32(seed);
  shadow(g, 8, 13, 7, 1);
  blob(g, [{ x: 8, y: 8, rx: 7.5, ry: 6 }, { x: 5, y: 9, rx: 4.5, ry: 4.5 }],
    { outline: '#4d4740', dark: '#8f877c', mid: '#b2aa9e', light: '#cbc4b9', hi: '#dcd6cc' }, r, { w: 16, h: 15 });
  for (let k = 0; k < 2; k++) { const x = 4 + Math.floor(r() * 7), y = 6 + Math.floor(r() * 4); rect(g, x, y, 2, 1, '#6e675e'); px(g, x, y + 1, '#7d766c'); }
  return c;
}

function palm(seed) {
  const [c, g] = makeCanvas(16, 16);
  const r = mulberry32(seed);
  shadow(g, 8, 14, 5, 1);
  rect(g, 7, 10, 2, 5, '#6a4a2a');
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (1.05 + (k / 8) * 0.9);
    const len = 6 + r() * 2;
    for (let t = 1; t < len; t++) {
      const x = Math.round(8 + Math.cos(a) * t), y = Math.round(10 + Math.sin(a) * t);
      px(g, x, y, t > len - 2 ? '#7cb458' : k % 2 ? '#3f7a32' : '#4f8c3a');
    }
  }
  return c;
}

function flamingo(frame) {
  const [c, g] = makeCanvas(12, 16);
  const pink = '#f19aa8', dark = '#d0707e', light = '#fbc4cc';
  rect(g, 5, 10, 1, 6, dark); rect(g, 7, 10, 1, 5, dark);
  rect(g, 3, 6, 6, 4, pink); rect(g, 4, 5, 4, 1, pink); rect(g, 3, 9, 6, 1, dark); rect(g, 4, 6, 3, 1, light);
  px(g, 2, 7, '#2a2a2a');
  const hy = frame ? 1 : 0;
  rect(g, 8, 2 + hy, 1, 5 - hy, pink); px(g, 9, 1 + hy, pink); rect(g, 9, 1 + hy, 2, 1, pink); px(g, 11, 2 + hy, '#2a2a2a'); px(g, 10, 2 + hy, '#f6f0e8');
  rect(g, 2, 13, 8, 1, 'rgba(255,255,255,0.35)');
  return c;
}

function olive(seed) {
  const [c, g] = makeCanvas(16, 22);
  const r = mulberry32(seed);
  shadow(g, 8, 19, 6, 2);
  // gnarled, twisted trunk
  rect(g, 6, 11, 4, 10, '#2e2116'); rect(g, 7, 11, 2, 9, '#8a7a62'); px(g, 6, 14, '#6a5a44'); px(g, 9, 16, '#6a5a44');
  rect(g, 5, 10, 2, 3, '#2e2116'); px(g, 5, 11, '#8a7a62'); rect(g, 9, 9, 2, 3, '#2e2116'); px(g, 10, 10, '#8a7a62');
  blob(g, [{ x: 8, y: 6.5, rx: 7.5, ry: 5 }, { x: 4, y: 9, rx: 3.6, ry: 3 }, { x: 12, y: 9, rx: 3.6, ry: 3 }],
    { outline: '#2a3a24', dark: '#4e6648', mid: '#6a845c', light: '#8aa27a', hi: '#a8bc96' }, r, { w: 16, h: 22 });
  for (let k = 0; k < 4; k++) px(g, 3 + Math.floor(r() * 10), 4 + Math.floor(r() * 6), '#3a3a2a');
  return c;
}

function fico(seed) {
  const [c, g] = makeCanvas(16, 20);
  const r = mulberry32(seed);
  shadow(g, 8, 18, 6, 1);
  const pad = { outline: '#1e3a1a', dark: '#3e7a36', mid: '#52924a', light: '#68aa5c', hi: '#86c070' };
  blob(g, [{ x: 8, y: 14, rx: 3.6, ry: 4.5 }, { x: 4.5, y: 10, rx: 3, ry: 3.8 }, { x: 11.5, y: 9.5, rx: 3, ry: 3.8 }, { x: 8, y: 6, rx: 2.8, ry: 3.4 }], pad, r, { w: 16, h: 20 });
  for (let k = 0; k < 10; k++) px(g, 3 + Math.floor(r() * 11), 4 + Math.floor(r() * 13), '#d8e8b0');
  for (const [x, y] of [[4, 6], [12, 5], [7, 2], [9, 3], [14, 8]]) { rect(g, x, y, 2, 2, '#2a1a12'); px(g, x, y, '#e8506a'); px(g, x + 1, y, '#f88a6a'); }
  return c;
}

export function buildObjectArt() {
  const v = (fn) => [0, 1, 2].map((k) => fn(k));
  return {
    [O.OAK]: v((k) => oak(100 + k, { outline: '#163516', dark: '#2a5a26', mid: '#357030', light: '#458a3a', hi: '#5ea24a' }, ['#6b4528', '#4a2f1b'])),
    [O.CORK]: v((k) => oak(200 + k, { outline: '#24381a', dark: '#46682f', mid: '#557c38', light: '#6a9245', hi: '#84a858' }, ['#b5562f', '#82391e'])),
    [O.PINE]: v((k) => pine(300 + k)),
    [O.BUSH]: v((k) => bush(400 + k, k === 1)),
    [O.BOULDER]: v((k) => boulder(500 + k)),
    [O.PALM]: v((k) => palm(600 + k)),
    [O.FLAMINGO]: [flamingo(0), flamingo(1)],
    [O.OLIVE]: v((k) => olive(700 + k)),
    [O.FICO]: v((k) => fico(800 + k)),
  };
}

// ---------- houses (Sardinian whitewashed / pastel walls, terracotta roofs)
const WALLS = ['#f1eadb', '#efe3c8', '#ebe2d2', '#e8b9a0', '#a8c8d8', '#e8d28a', '#c8d8a8', '#dfb0bc'];
const SHUTTERS = ['#3f7a4a', '#3a6a9a', '#7a4a2a', '#2f5f6a'];

export function makeHouse(w, h, style) {
  const r = mulberry32(style * 31 + 7);
  const W = w * 16, roofH = 8 + h * 6, wallH = 20, H = h * 16 + 14;
  const [c, g] = makeCanvas(W, H);
  const wall = WALLS[style % WALLS.length];
  const shut = SHUTTERS[(style >> 3) % SHUTTERS.length];
  const wallTop = H - wallH;
  // walls
  rect(g, 1, wallTop, W - 2, wallH, wall);
  rect(g, 1, wallTop, 2, wallH, shade(wall, 0.25));
  rect(g, W - 4, wallTop, 3, wallH, shade(wall, -0.1));
  speckle(g, r, W / 2, [shade(wall, -0.06)], 2, wallTop + 2, W - 4, wallH - 4);
  rect(g, 1, H - 2, W - 2, 2, '#9c9386');
  rect(g, 0, wallTop, 1, wallH, '#3b2a1a'); rect(g, W - 1, wallTop, 1, wallH, '#3b2a1a'); rect(g, 0, H - 1, W, 1, '#3b2a1a');
  // roof (coppi)
  const ry0 = wallTop - roofH;
  for (let y = ry0; y < wallTop + 2; y++) {
    for (let x = 0; x < W; x++) {
      const row = Math.floor((y - ry0) / 4);
      const k = (x + (row % 2) * 2) % 4;
      let col = k < 2 ? '#c05e36' : '#a64d2b';
      if ((y - ry0) % 4 === 3) col = '#8a3d22';
      if (k === 0 && (y - ry0) % 4 === 0) col = '#d6774a';
      px(g, x, y, col);
    }
  }
  rect(g, 0, ry0, W, 2, '#7a3218'); rect(g, 1, ry0, W - 2, 1, '#cf6b40');
  rect(g, 0, wallTop + 2, W, 1, '#5a2614');
  rect(g, 0, ry0, 1, roofH + 3, '#5a2614'); rect(g, W - 1, ry0, 1, roofH + 3, '#5a2614');
  if (r() < 0.5) { const cx = 4 + Math.floor(r() * (W - 12)); rect(g, cx, ry0 - 5, 5, 6, '#e6ddcc'); rect(g, cx, ry0 - 5, 5, 1, '#8a3d22'); rect(g, cx + 3, ry0 - 4, 2, 5, '#c9bfae'); }
  // door
  const dx = (w >> 1) * 16 + 4;
  rect(g, dx - 1, H - 15, 10, 14, '#3b2a1a');
  rect(g, dx, H - 14, 8, 13, '#6b4528');
  rect(g, dx + 4, H - 14, 1, 13, '#4f321c');
  rect(g, dx, H - 14, 8, 1, '#8a5e38');
  px(g, dx + 6, H - 8, '#d8b060');
  rect(g, dx - 1, H - 16, 10, 1, '#c9bfae');
  // windows
  for (let tx = 0; tx < w; tx++) {
    if (tx === (w >> 1)) continue;
    const wx = tx * 16 + 5, wy = wallTop + 4;
    rect(g, wx - 2, wy - 1, 10, 8, '#3b2a1a');
    rect(g, wx - 1, wy, 2, 6, shut); rect(g, wx + 5, wy, 2, 6, shut);
    rect(g, wx + 1, wy, 4, 6, '#2e3c4c'); px(g, wx + 1, wy, '#6c8aa8'); rect(g, wx + 3, wy, 1, 6, '#e6ddcc');
    if (r() < 0.6) { rect(g, wx, wy + 6, 6, 2, '#9a5a3a'); px(g, wx + 1, wy + 5, '#d83a3a'); px(g, wx + 3, wy + 5, '#e85a6a'); px(g, wx + 4, wy + 5, '#4a8a3a'); }
  }
  return c;
}

export function makeFountain() {
  const [c, g] = makeCanvas(16, 24);
  shadow(g, 8, 21, 7, 2);
  rect(g, 1, 15, 14, 7, '#6f685e');
  rect(g, 2, 15, 12, 6, '#b8b0a3');
  rect(g, 3, 15, 10, 3, '#4aa3cb'); rect(g, 4, 16, 3, 1, '#86d0ea');
  rect(g, 2, 20, 12, 1, '#9a9184');
  rect(g, 6, 5, 4, 11, '#5f584f'); rect(g, 7, 5, 2, 10, '#c4bbaf'); rect(g, 7, 5, 1, 10, '#d8d0c4');
  rect(g, 4, 3, 8, 3, '#5f584f'); rect(g, 5, 3, 6, 2, '#c4bbaf');
  px(g, 5, 6, '#86d0ea'); px(g, 4, 8, '#86d0ea'); px(g, 3, 11, '#86d0ea'); px(g, 10, 6, '#86d0ea'); px(g, 11, 8, '#86d0ea'); px(g, 12, 11, '#86d0ea');
  return c;
}

export function makeSign() {
  const [c, g] = makeCanvas(16, 20);
  shadow(g, 8, 18, 5, 1);
  rect(g, 7, 9, 2, 10, '#4a3020');
  rect(g, 1, 2, 14, 9, '#3b2a1a'); rect(g, 2, 3, 12, 7, '#a67844'); rect(g, 2, 3, 12, 1, '#c39158');
  rect(g, 4, 5, 8, 1, '#5a3a1e'); rect(g, 4, 7, 6, 1, '#5a3a1e');
  return c;
}

// A food shop: a house with a striped awning over the door and a painted sign on the roof.
export function makeShop(awning, iconName, style) {
  const c = makeHouse(3, 2, style);
  const g = c.getContext('2d');
  const H = c.height, wallTop = H - 20;
  // awning
  for (let x = 13; x < 35; x++) {
    const col = Math.floor((x - 13) / 3) % 2 ? awning[1] : awning[0];
    rect(g, x, wallTop + 1, 1, 5, col);
    if ((x - 13) % 3 !== 1) px(g, x, wallTop + 6, col);
  }
  rect(g, 12, wallTop, 24, 1, '#3b2a1a');
  rect(g, 12, wallTop + 1, 1, 6, '#3b2a1a'); rect(g, 35, wallTop + 1, 1, 6, '#3b2a1a');
  // sign board with the shop icon
  rect(g, 13, wallTop - 19, 22, 20, '#3b2a1a');
  rect(g, 14, wallTop - 18, 20, 18, '#f3e6c4');
  rect(g, 14, wallTop - 18, 20, 1, '#fff8e4');
  g.drawImage(icon(iconName), 16, wallTop - 17);
  return c;
}

// A habitable house of a village: a plain house with a wooden name plate and a lantern by the door.
export function makeHomeHouse(w, h, style) {
  const c = makeHouse(w, h, style);
  const g = c.getContext('2d');
  const H = c.height, dx = (w >> 1) * 16 + 4;
  rect(g, dx + 10, H - 13, 5, 4, '#3b2a1a'); rect(g, dx + 11, H - 12, 3, 2, '#d8b060');
  rect(g, dx - 4, H - 15, 3, 4, '#2b1d14'); rect(g, dx - 3, H - 14, 1, 2, '#ffd870');
  rect(g, dx, H - 1, 8, 1, '#8a3a2a');
  return c;
}

// Village emporio (buys everything) and Casa dei Mestieri: shop-like buildings with their own sign.
export function makeEmporio(style) { return makeShop(['#3a5a8a', '#f3e6c4'], 'emporio', style); }
export function makeMestieri(style) {
  const c = makeShop(['#6a4a2a', '#d8b070'], 'mestieri', style);
  const g = c.getContext('2d');
  const H = c.height;
  // a woodpile and a basket by the wall
  rect(g, 37, H - 8, 9, 6, '#3b2a1a'); for (let k = 0; k < 3; k++) { rect(g, 38, H - 7 + k * 2, 7, 1, '#a8763e'); px(g, 38 + k * 2, H - 7 + k * 2, '#d8b070'); }
  rect(g, 2, H - 7, 7, 5, '#3b2a1a'); rect(g, 3, H - 6, 5, 3, '#d8b070'); px(g, 4, H - 5, '#a8763e'); px(g, 6, H - 5, '#a8763e');
  return c;
}
