// Small roaming animals: 2 walking frames, drawn facing left (mirrored when walking right).
import { makeCanvas, rect, px, blob } from './pixel.js';
import { mulberry32 } from '../util/rng.js';

const INK = '#2b1d14';

function shadow(g, cx, cy, rx) {
  g.fillStyle = 'rgba(20,30,10,0.28)';
  g.fillRect(cx - rx, cy, rx * 2, 1);
  g.fillRect(cx - rx + 1, cy - 1, rx * 2 - 2, 3);
}

function ell(g, cx, cy, rx, ry, col) {
  g.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.4)) ** 2)));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}

// generic four-legged animal facing left. o: { W, H, body: [cx, cy, rx, ry], pal, legs: [x...], legTop, legLen, legCol }
function quad(o, frame, after) {
  const [c, g] = makeCanvas(o.W, o.H);
  const r = mulberry32(o.seed || 1);
  const [bx, by, rx, ry] = o.body;
  shadow(g, bx, o.H - 2, rx + 1);
  o.legs.forEach((x, k) => {
    const lift = frame && k % 2 ? 1 : 0;
    const sway = frame ? (k % 2 ? -1 : 1) : 0;
    rect(g, x + sway - 1, o.legTop, 3, o.legLen - lift + 1, INK);
    rect(g, x + sway, o.legTop, 1, o.legLen - lift, o.legCol);
  });
  if (o.tail) o.tail(g, frame);
  blob(g, [{ x: bx, y: by, rx, ry }], o.pal, r, { w: o.W, h: o.H, dither: 0.25 });
  after(g, frame, r);
  return c;
}

const DRAW = {
  pecora(frame) {
    return quad({ W: 16, H: 15, seed: 11, body: [9, 8, 5.8, 3.8], legs: [6, 8, 11, 13], legTop: 10, legLen: 4, legCol: '#5a4a3e',
      pal: { outline: '#7a705e', dark: '#d8ceb6', mid: '#ece4d0', light: '#fbf6ea', hi: '#ffffff' } }, frame, (g) => {
      ell(g, 3, 6 + (frame ? 1 : 0), 2, 2, INK); ell(g, 3, 6 + (frame ? 1 : 0), 1, 1, '#efe2cc');
      const hy = 5 + (frame ? 1 : 0);
      rect(g, 1, hy, 4, 3, INK); rect(g, 2, hy, 2, 2, '#efe2cc'); px(g, 2, hy, INK); rect(g, 4, hy - 1, 2, 1, '#cbbfa8');
      px(g, 12, 6, '#ffffff'); px(g, 7, 6, '#ffffff');
    });
  },
  capra(frame) {
    return quad({ W: 16, H: 16, seed: 12, body: [9, 9, 5, 3], legs: [6, 8, 11, 13], legTop: 11, legLen: 4, legCol: '#2a1a12',
      tail: (g) => { rect(g, 14, 6, 1, 2, INK); },
      pal: { outline: '#1e140e', dark: '#3e2618', mid: '#5a3a24', light: '#7a5434', hi: '#9a6e46' } }, frame, (g) => {
      const hy = frame ? 5 : 4;
      rect(g, 3, hy + 2, 3, 4, '#1e140e'); rect(g, 4, hy + 2, 1, 3, '#5a3a24');
      rect(g, 1, hy, 4, 3, '#1e140e'); rect(g, 2, hy + 1, 2, 1, '#5a3a24'); px(g, 2, hy + 1, '#e8d080');
      px(g, 1, hy + 3, '#1e140e'); px(g, 1, hy + 4, '#3e2618'); // beard
      px(g, 4, hy - 1, INK); px(g, 5, hy - 2, INK); px(g, 6, hy - 2, '#8a7a6a'); px(g, 7, hy - 1, '#8a7a6a'); // horns
      rect(g, 8, 9, 3, 1, '#7a5434');
    });
  },
  asino(frame) {
    return quad({ W: 20, H: 18, seed: 13, body: [11, 9, 6.5, 3.8], legs: [7, 9, 14, 16], legTop: 11, legLen: 5, legCol: '#5a5452',
      tail: (g, f) => { rect(g, 18, 8, 1, 5 - f, INK); px(g, 18, 13 - f, '#3a3432'); },
      pal: { outline: '#3e3a38', dark: '#7a7472', mid: '#948e8a', light: '#aaa49e', hi: '#bdb8b2' } }, frame, (g) => {
      const hy = frame ? 6 : 5;
      rect(g, 4, hy, 4, 6, '#3e3a38'); rect(g, 5, hy + 1, 2, 4, '#948e8a');
      rect(g, 1, hy + 2, 5, 4, '#3e3a38'); rect(g, 2, hy + 3, 3, 2, '#948e8a'); rect(g, 1, hy + 4, 2, 2, '#d8d0c8'); px(g, 4, hy + 3, INK);
      rect(g, 5, hy - 4, 2, 5, '#3e3a38'); px(g, 5, hy - 3, '#b8a8a0'); rect(g, 7, hy - 3, 1, 4, '#3e3a38'); // ears
      rect(g, 8, 6, 8, 1, '#4a4442'); // dark stripe on the back
      rect(g, 8, 11, 6, 1, '#cfc8c0');
    });
  },
  cinghiale(frame) {
    return quad({ W: 16, H: 14, seed: 14, body: [9, 7, 5.6, 3.6], legs: [6, 8, 11, 13], legTop: 9, legLen: 3, legCol: '#1e1612',
      tail: (g) => { px(g, 15, 6, INK); px(g, 15, 7, INK); },
      pal: { outline: '#140e0a', dark: '#2e221a', mid: '#44342a', light: '#5e4a3a', hi: '#6e5a48' } }, frame, (g) => {
      const hy = frame ? 7 : 6;
      rect(g, 1, hy, 4, 3, '#140e0a'); rect(g, 2, hy, 2, 2, '#44342a'); rect(g, 0, hy + 1, 2, 2, '#140e0a'); px(g, 0, hy + 1, '#6a4a3a');
      px(g, 2, hy + 2, '#f4eedc'); px(g, 3, hy - 1, INK); px(g, 3, hy, '#e8d080');
      for (let x = 6; x < 13; x += 2) px(g, x, 3, '#140e0a'); // bristles
    });
  },
  muflone(frame) {
    return quad({ W: 18, H: 17, seed: 15, body: [10, 9, 5.5, 3.4], legs: [7, 9, 12, 14], legTop: 11, legLen: 4, legCol: '#e8e0d0',
      tail: (g) => { rect(g, 16, 7, 1, 2, INK); },
      pal: { outline: '#3a1e10', dark: '#6a3a1e', mid: '#8a4e28', light: '#a8663a', hi: '#bf7c4a' } }, frame, (g) => {
      const hy = frame ? 6 : 5;
      rect(g, 4, hy + 1, 3, 5, '#3a1e10'); rect(g, 5, hy + 2, 1, 3, '#8a4e28');
      rect(g, 1, hy, 5, 3, '#3a1e10'); rect(g, 2, hy + 1, 3, 1, '#8a4e28'); rect(g, 1, hy + 2, 2, 1, '#e8e0d0'); px(g, 3, hy + 1, INK);
      // big curled horns
      for (const [x, y] of [[5, hy - 1], [6, hy - 2], [7, hy - 2], [8, hy - 1], [8, hy], [7, hy + 1], [6, hy + 1]]) { px(g, x, y, '#3a3024'); }
      px(g, 6, hy - 1, '#b8a888'); px(g, 7, hy - 1, '#c8b898'); px(g, 7, hy, '#a89878');
      rect(g, 10, 8, 3, 2, '#efe6d4'); // pale saddle patch
      rect(g, 7, 11, 7, 1, '#efe6d4');
    });
  },
  cervo(frame) {
    return quad({ W: 20, H: 21, seed: 16, body: [11, 12, 6, 3.6], legs: [7, 9, 14, 16], legTop: 14, legLen: 5, legCol: '#4a2e1a',
      tail: (g) => { rect(g, 17, 10, 1, 2, '#f4eedc'); },
      pal: { outline: '#3a2010', dark: '#6a3e22', mid: '#8a5430', light: '#a46c40', hi: '#b8824e' } }, frame, (g) => {
      const hy = frame ? 7 : 6;
      rect(g, 4, hy + 1, 4, 6, '#3a2010'); rect(g, 5, hy + 2, 2, 4, '#8a5430');
      rect(g, 1, hy, 5, 3, '#3a2010'); rect(g, 2, hy + 1, 3, 1, '#8a5430'); px(g, 1, hy + 2, INK); px(g, 3, hy, INK);
      // antlers
      const a = '#d8c8a0';
      for (const [x, y] of [[5, hy - 1], [5, hy - 2], [5, hy - 3], [4, hy - 4], [6, hy - 4], [6, hy - 2], [7, hy - 3], [3, hy - 2], [8, hy - 4], [4, hy - 5]]) px(g, x, y, a);
      for (const [x, y] of [[9, 10], [12, 10], [14, 11], [10, 12]]) px(g, x, y, '#c8945e');
    });
  },
  cavallino(frame) {
    return quad({ W: 20, H: 19, seed: 17, body: [11, 10, 6, 3.6], legs: [7, 9, 14, 16], legTop: 12, legLen: 5, legCol: '#1e140e',
      tail: (g, f) => { rect(g, 17, 8, 2, 6 - f, '#140e0a'); },
      pal: { outline: '#140c08', dark: '#2a1a10', mid: '#3e2818', light: '#523624', hi: '#644430' } }, frame, (g) => {
      const hy = frame ? 4 : 3;
      rect(g, 4, hy + 2, 4, 7, '#140c08'); rect(g, 5, hy + 3, 2, 5, '#3e2818');
      rect(g, 1, hy + 3, 5, 4, '#140c08'); rect(g, 2, hy + 4, 3, 2, '#3e2818'); px(g, 4, hy + 4, INK); px(g, 1, hy + 5, '#523624');
      rect(g, 6, hy + 1, 2, 2, '#140c08'); // ear
      for (let k = 0; k < 6; k++) px(g, 7 + (k >> 1), hy + 2 + k, '#0a0604'); // mane
    });
  },
  lepre(frame) {
    const [c, g] = makeCanvas(14, 13);
    shadow(g, 7, 11, 4);
    const r = mulberry32(18);
    const dy = frame ? -1 : 0;
    blob(g, [{ x: 8, y: 8 + dy, rx: 4.2, ry: 2.8 }], { outline: '#3a2a1a', dark: '#7a5a3a', mid: '#9a7650', light: '#b89068', hi: '#c8a47c' }, r, { w: 14, h: 13 });
    rect(g, frame ? 9 : 10, 10, 3, 1, '#3a2a1a'); rect(g, frame ? 4 : 5, 10, 2, 1, '#3a2a1a'); // feet
    rect(g, 2, 5 + dy, 4, 3, '#3a2a1a'); rect(g, 3, 6 + dy, 2, 1, '#9a7650'); px(g, 3, 6 + dy, INK);
    rect(g, 4, 1 + dy, 2, 5, '#3a2a1a'); px(g, 4, 2 + dy, '#c8a47c'); px(g, 4, 3 + dy, '#c8a47c'); rect(g, 6, 2 + dy, 1, 4, '#3a2a1a');
    rect(g, 12, 7 + dy, 1, 1, '#f4eedc');
    return c;
  },
  pernice(frame) {
    const [c, g] = makeCanvas(12, 11);
    shadow(g, 6, 9, 3);
    const r = mulberry32(19);
    blob(g, [{ x: 6.5, y: 6, rx: 4, ry: 2.8 }], { outline: '#3a3028', dark: '#7a6a5a', mid: '#9a8a78', light: '#b4a490', hi: '#c8b8a4' }, r, { w: 12, h: 11 });
    const hy = frame ? 3 : 2;
    rect(g, 1, hy, 3, 3, '#3a3028'); px(g, 2, hy + 1, '#b4a490'); px(g, 0, hy + 1, '#c83a2a'); px(g, 2, hy, INK);
    rect(g, 3, 5, 2, 2, '#8a3a2a'); px(g, 3, 6, '#f4eedc'); // chestnut collar
    for (const [x, y] of [[7, 5], [9, 6], [8, 7]]) px(g, x, y, '#5a4a3a');
    rect(g, frame ? 4 : 5, 9, 1, 1, '#c83a2a'); rect(g, frame ? 8 : 7, 9, 1, 1, '#c83a2a');
    return c;
  },
  gallina(frame) {
    const [c, g] = makeCanvas(12, 12);
    shadow(g, 6, 10, 3);
    const r = mulberry32(20);
    blob(g, [{ x: 7, y: 6.5, rx: 4, ry: 3.2 }], { outline: '#5a3a24', dark: '#a8683a', mid: '#c4844a', light: '#dca066', hi: '#ecb47a' }, r, { w: 12, h: 12 });
    const hy = frame ? 3 : 2;
    rect(g, 2, hy, 3, 3, '#5a3a24'); px(g, 3, hy + 1, '#dca066'); px(g, 3, hy, INK);
    px(g, 3, hy - 1, '#d83a2a'); px(g, 2, hy - 1, '#d83a2a'); px(g, 1, hy + 1, '#e8b030'); px(g, 2, hy + 3, '#d83a2a');
    rect(g, 10, 3, 1, 3, '#5a3a24'); px(g, 11, 3, '#3a6a3a');
    px(g, frame ? 5 : 6, 10, '#e8b030'); px(g, frame ? 8 : 7, 10, '#e8b030');
    return c;
  },
};

// { kind: [[leftFrame0, leftFrame1], [rightFrame0, rightFrame1]] }
export function buildAnimalArt() {
  const out = {};
  for (const [kind, fn] of Object.entries(DRAW)) {
    const left = [fn(0), fn(1)];
    const right = left.map((src) => {
      const [c, g] = makeCanvas(src.width, src.height);
      g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
      return c;
    });
    out[kind] = [left, right];
  }
  return out;
}
