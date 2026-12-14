// Procedural pixel-art sprites for the historical / magic sites.
// Each sprite is footprint-wide and bottom-aligned to the footprint; it may extend upward.
import { makeCanvas, rect, px, blob, speckle, shade } from './pixel.js';
import { mulberry32, hash2 } from '../util/rng.js';
import { LANDMARK_FOOT } from '../world/tiles.js';

const STONE = { light: '#c2b6a2', mid: '#a09482', dark: '#7b7062', mortar: '#5f574c', outline: '#3d362e' };
const BASALT = { light: '#a29b91', mid: '#827b73', dark: '#625c56', mortar: '#47433e', outline: '#2c2926' };
const LIME = { light: '#ebe5d8', mid: '#d2cab9', dark: '#aca393', mortar: '#8b8374', outline: '#4e483e' };
const SANDST = { light: '#e9d6aa', mid: '#cfb88a', dark: '#a9926b', mortar: '#8a7655', outline: '#4f4231' };
const GRANITE = { light: '#dcd5ca', mid: '#bdb5a9', dark: '#968e83', mortar: '#736c63', outline: '#4a453f' };
const TRACHYTE = { light: '#d9ad86', mid: '#c0906a', dark: '#9a6c4e', mortar: '#7a5038', outline: '#4a2e1e' };
const DARK = '#17120e';

function groundShadow(g, cx, cy, rx, ry) {
  g.fillStyle = 'rgba(20,30,10,0.25)';
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2)));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}

// Truncated cone built of curved stone courses (nuraghe towers).
function cone(g, cx, top, bottom, wTop, wBot, pal, seed, { lichen = 0, ruined = true } = {}) {
  const H = bottom - top;
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / H;
    const hw = (wTop + (wBot - wTop) * t) / 2;
    const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw) - 1;
    const course = Math.floor((bottom - y) / 4);
    const yin = (bottom - y) % 4;
    let prevB = null;
    for (let x = x0; x <= x1; x++) {
      if (ruined && y - top < 3 && hash2(x, y, seed) < 0.25 * (3 - (y - top))) continue;
      const nx = Math.max(-1, Math.min(1, (x + 0.5 - cx) / hw));
      const ang = Math.asin(nx);
      const b = Math.floor((ang * hw) / 5 + (course % 2) * 0.5);
      const lv = -nx * 0.7 + (hash2(b, course, seed) - 0.5) * 0.6;
      let col = lv > 0.3 ? pal.light : lv < -0.3 ? pal.dark : pal.mid;
      if (lichen && hash2(x, y, seed + 5) < lichen) col = hash2(x, y, seed + 6) < 0.5 ? '#c0603a' : '#a84a2c';
      if (yin === 0 || (prevB !== null && b !== prevB)) col = pal.mortar;
      if (x === x0 || x === x1) col = pal.outline;
      prevB = b;
      px(g, x, y, col);
    }
  }
  // top surface (seen slightly from above)
  const hwT = wTop / 2;
  for (let x = Math.round(cx - hwT) + 1; x < Math.round(cx + hwT) - 1; x++) {
    if (hash2(x, top, seed) < 0.3) continue;
    px(g, x, top, pal.light);
  }
}

// Flat wall made of rectangular blocks.
function flatWall(g, x0, y0, x1, y1, pal, seed, { lichen = 0, ragged = true, bw = 6, bh = 4 } = {}) {
  for (let y = y0; y <= y1; y++) {
    const row = Math.floor((y - y0) / bh);
    for (let x = x0; x <= x1; x++) {
      if (ragged && y - y0 < 2 && hash2(x >> 2, row, seed) < 0.4) continue;
      const b = Math.floor((x - x0 + (row % 2) * (bw >> 1)) / bw);
      const lv = (hash2(b, row, seed) - 0.5) * 0.9 + (y - y0 < bh ? 0.35 : 0);
      let col = lv > 0.25 ? pal.light : lv < -0.25 ? pal.dark : pal.mid;
      if (lichen && hash2(x, y, seed + 5) < lichen) col = '#c0603a';
      if ((y - y0) % bh === bh - 1 || (x - x0 + (row % 2) * (bw >> 1)) % bw === 0) col = pal.mortar;
      if (x === x0 || x === x1 || y === y1) col = pal.outline;
      px(g, x, y, col);
    }
  }
}

function doorway(g, cx, bottom, w = 6, h = 11, lintel = STONE) {
  rect(g, cx - (w >> 1) - 1, bottom - h - 1, w + 2, h + 1, lintel.outline);
  rect(g, cx - (w >> 1), bottom - h, w, h, DARK);
  rect(g, cx - (w >> 1), bottom - h, w, 2, '#2a221b');
  rect(g, cx - (w >> 1) - 3, bottom - h - 3, w + 6, 3, lintel.outline);
  rect(g, cx - (w >> 1) - 2, bottom - h - 3, w + 4, 2, lintel.light);
  // relieving window (finestrino di scarico)
  px(g, cx - 1, bottom - h - 5, DARK); px(g, cx, bottom - h - 5, DARK); px(g, cx - 1, bottom - h - 4, DARK); px(g, cx, bottom - h - 4, DARK);
}

function grassTufts(g, r, x0, x1, y) {
  for (let k = 0; k < (x1 - x0) / 5; k++) {
    const x = x0 + Math.floor(r() * (x1 - x0));
    px(g, x, y, '#4f8a33'); px(g, x + 1, y - 1, '#5e9a3d'); px(g, x + 2, y, '#4f8a33');
  }
}

function ellipseFill(g, cx, cy, rx, ry, col) {
  g.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.3)) ** 2)));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}

const SPRITES = {
  nuraghe(g, W, H, r) {
    groundShadow(g, W / 2, H - 3, 22, 3);
    cone(g, 24, 6, H - 2, 30, 44, BASALT, 11);
    doorway(g, 24, H - 2, 6, 11, BASALT);
    grassTufts(g, r, 4, 44, H - 2);
  },
  nuraghe_complex(g, W, H, r, opts = {}) {
    const pal = opts.pal || BASALT, lichen = opts.lichen || 0;
    groundShadow(g, W / 2, H - 3, 38, 4);
    cone(g, 18, 30, 64, 18, 22, pal, 21, { lichen });
    cone(g, 62, 30, 64, 18, 22, pal, 22, { lichen });
    cone(g, 40, 2, 66, 24, 34, pal, 23, { lichen });
    flatWall(g, 10, 46, 70, H - 2, pal, 24, { lichen });
    cone(g, 12, 38, H - 2, 18, 24, pal, 25, { lichen });
    cone(g, 68, 38, H - 2, 18, 24, pal, 26, { lichen });
    doorway(g, 40, H - 2, 6, 10, pal);
    grassTufts(g, r, 2, 78, H - 2);
  },
  nuraghe_red(g, W, H, r) { SPRITES.nuraghe_complex(g, W, H, r, { pal: STONE, lichen: 0.09 }); },
  pozzo(g, W, H, r) {
    // paved enclosure seen from above with the keyhole-shaped stairway
    ellipseFill(g, 24, 22, 23, 15, BASALT.outline);
    ellipseFill(g, 24, 22, 22, 14, '#b8ad9c');
    for (let y = 8; y < 37; y += 5) for (let x = 0; x < 48; x += 7) px(g, x + ((y / 5) % 2) * 3, y, '#9c9282');
    // tholos opening
    ellipseFill(g, 24, 12, 7, 5, LIME.outline);
    ellipseFill(g, 24, 12, 6, 4, DARK);
    // stairs: wide at the front, narrowing and darkening towards the water
    const steps = 9;
    for (let s = 0; s < steps; s++) {
      const y = 34 - s * 2.4, t = s / steps;
      const hw = Math.round(8 - t * 4);
      const col = shade('#d8cfbf', -t * 0.85);
      rect(g, 24 - hw - 1, Math.round(y) - 2, hw * 2 + 2, 3, LIME.outline);
      rect(g, 24 - hw, Math.round(y) - 2, hw * 2, 2, col);
    }
    rect(g, 21, 14, 6, 3, '#1f4f6a'); px(g, 22, 15, '#4a8ab0');
    // dressed blocks rim
    for (let s = 0; s < 10; s++) { px(g, 14 - (s >> 2), 14 + s * 2, LIME.light); px(g, 33 + (s >> 2), 14 + s * 2, LIME.light); }
    grassTufts(g, r, 2, 46, 36);
  },
  fonte(g, W, H, r) {
    groundShadow(g, 24, H - 3, 20, 3);
    // little temple with a double-pitched roof
    flatWall(g, 10, 22, 38, H - 6, LIME, 31, { ragged: false, bw: 7, bh: 4 });
    for (let y = 6; y < 23; y++) {
      const hw = Math.round(((y - 6) / 16) * 16);
      for (let x = 24 - hw; x <= 24 + hw; x++) px(g, x, y, (x === 24 - hw || x === 24 + hw) ? LIME.outline : ((y + (x >> 2)) % 4 === 0 ? LIME.mortar : (x < 24 ? LIME.light : LIME.mid)));
    }
    rect(g, 9, 22, 31, 2, LIME.outline);
    rect(g, 20, 26, 8, H - 32, DARK); rect(g, 19, 25, 10, 1, LIME.outline);
    rect(g, 21, H - 9, 6, 2, '#2f6f9a');
    rect(g, 12, H - 6, 24, 4, '#4aa3cb'); rect(g, 14, H - 5, 6, 1, '#86d0ea'); rect(g, 11, H - 2, 26, 1, LIME.outline);
  },
  tomba(g, W, H, r) {
    groundShadow(g, 40, H - 6, 38, 5);
    // burial gallery mound behind the stele
    blob(g, [{ x: 40, y: 26, rx: 16, ry: 12 }], { outline: STONE.outline, dark: STONE.dark, mid: STONE.mid, light: STONE.light }, r, { w: 80, h: 72 });
    for (let k = 0; k < 18; k++) px(g, 28 + Math.floor(r() * 24), 16 + Math.floor(r() * 18), STONE.mortar);
    // exedra slabs on an arc, from back to front
    const slabs = [];
    for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) {
      const a = (k / 6.5) * Math.PI * 0.5;
      slabs.push({ x: 40 + s * Math.sin(a) * 36, base: 58 + (1 - Math.cos(a)) * 12, h: 24 - k * 2.4 });
    }
    slabs.sort((a, b) => a.base - b.base);
    for (const s of slabs) {
      const x0 = Math.round(s.x - 3), y0 = Math.round(s.base - s.h);
      rect(g, x0 - 1, y0 - 1, 8, Math.round(s.h) + 2, GRANITE.outline);
      rect(g, x0, y0, 6, Math.round(s.h), GRANITE.mid);
      rect(g, x0, y0, 2, Math.round(s.h), GRANITE.light);
      rect(g, x0 + 4, y0, 2, Math.round(s.h), GRANITE.dark);
    }
    // central arched stele
    const sx0 = 31, sx1 = 49, top = 6, bot = 64;
    for (let y = top; y <= bot; y++) {
      for (let x = sx0; x <= sx1; x++) {
        const cy = top + 9.5;
        if (y < cy && ((x + 0.5 - 40) ** 2 + (y - cy) ** 2) > 9.6 ** 2) continue;
        const edge = y === bot || x === sx0 || x === sx1 || (y < cy && ((x + 0.5 - 40) ** 2 + (y - cy) ** 2) > 8.7 ** 2);
        let col = x < 36 ? GRANITE.light : x > 45 ? GRANITE.dark : GRANITE.mid;
        if (hash2(x, y, 41) < 0.08) col = GRANITE.dark;
        if (y === 34 || y === 35) col = GRANITE.outline;
        if (y === 33 || y === 36) col = GRANITE.light;
        if (edge) col = GRANITE.outline;
        px(g, x, y, col);
      }
    }
    rect(g, 37, 55, 7, 9, DARK); rect(g, 36, 54, 9, 1, GRANITE.outline);
    grassTufts(g, r, 2, 78, H - 6);
  },
  altare(g, W, H, r) {
    groundShadow(g, 32, H - 3, 31, 4);
    // lower terrace: top surface + front face
    for (let y = 26; y < H - 1; y++) {
      const t = (y - 26) / (H - 27);
      const x0 = Math.round(8 - t * 6), x1 = Math.round(56 + t * 6);
      const face = y > 44;
      for (let x = x0; x <= x1; x++) {
        let col = face ? (((x >> 2) + (y >> 2)) % 2 ? LIME.mid : LIME.dark) : '#c9bfa8';
        if (face && (y % 4 === 0 || (x + ((y >> 2) % 2) * 3) % 6 === 0)) col = LIME.mortar;
        if (x === x0 || x === x1 || y === H - 2 || y === 44) col = LIME.outline;
        px(g, x, y, col);
      }
    }
    // upper terrace
    for (let y = 10; y < 38; y++) {
      const t = (y - 10) / 27;
      const x0 = Math.round(20 - t * 5), x1 = Math.round(44 + t * 5);
      const face = y > 26;
      for (let x = x0; x <= x1; x++) {
        let col = face ? (((x >> 2) + (y >> 2)) % 2 ? LIME.light : LIME.mid) : '#d8cfb9';
        if (face && (y % 4 === 0 || (x + ((y >> 2) % 2) * 3) % 6 === 0)) col = LIME.mortar;
        if (x === x0 || x === x1 || y === 37 || y === 26 || y === 10) col = LIME.outline;
        px(g, x, y, col);
      }
    }
    // ramp
    for (let y = 30; y < H - 1; y++) {
      const t = (y - 30) / (H - 31);
      const hw = Math.round(5 + t * 3);
      for (let x = 32 - hw; x <= 32 + hw; x++) px(g, x, y, x === 32 - hw || x === 32 + hw ? LIME.outline : (y % 3 === 0 ? '#bdb29a' : '#e2d9c4'));
    }
    blob(g, [{ x: 57, y: 52, rx: 5, ry: 4.5 }], { outline: LIME.outline, dark: LIME.dark, mid: LIME.mid, light: LIME.light }, r, { w: 64, h: 64 });
    rect(g, 4, 30, 4, 16, LIME.outline); rect(g, 5, 31, 2, 14, LIME.mid); px(g, 5, 31, LIME.light);
  },
  domus(g, W, H, r) {
    groundShadow(g, 24, H - 3, 22, 3);
    blob(g, [{ x: 24, y: 28, rx: 23, ry: 17 }, { x: 14, y: 30, rx: 13, ry: 14 }, { x: 34, y: 26, rx: 13, ry: 14 }], TRACHYTE, r, { w: 48, h: 48 });
    speckle(g, r, 40, [TRACHYTE.dark, TRACHYTE.light], 6, 16, 36, 26);
    for (const [x, y] of [[9, 30], [21, 34], [33, 29]]) {
      rect(g, x - 1, y - 1, 8, 9, TRACHYTE.outline);
      rect(g, x, y, 6, 7, DARK);
      rect(g, x, y, 6, 1, '#3a2a20');
    }
    // carved bull horns above the middle door
    const hx = 24, hy = 27;
    for (const s of [-1, 1]) { px(g, hx + s * 2, hy, '#7a2a1c'); px(g, hx + s * 3, hy - 1, '#7a2a1c'); px(g, hx + s * 4, hy - 2, '#7a2a1c'); px(g, hx + s * 4, hy - 3, '#7a2a1c'); }
    rect(g, hx - 2, hy, 5, 1, '#7a2a1c');
  },
  grotta(g, W, H, r) {
    blob(g, [{ x: 24, y: 30, rx: 24, ry: 26 }, { x: 10, y: 38, rx: 12, ry: 18 }, { x: 38, y: 36, rx: 12, ry: 20 }], LIME, r, { w: 48, h: 56 });
    for (let x = 4; x < 44; x += 3) { const h = 4 + Math.floor(r() * 10); rect(g, x, 12 + Math.floor(r() * 8), 1, h, LIME.dark); }
    // cave mouth
    for (let y = 26; y < H; y++) {
      const t = (y - 26) / (H - 26);
      const hw = Math.round(11 * Math.sqrt(Math.min(1, t * 2.2)));
      rect(g, 24 - hw - 1, y, hw * 2 + 2, 1, LIME.outline);
      rect(g, 24 - hw, y, hw * 2, 1, t < 0.3 ? '#2a241e' : DARK);
    }
    for (const x of [18, 21, 25, 28]) { px(g, x, 29, LIME.dark); px(g, x, 30, LIME.dark); if (x % 2) px(g, x, 31, LIME.dark); }
    rect(g, 16, H - 3, 16, 2, '#2f6f9a'); rect(g, 19, H - 3, 4, 1, '#4aa3cb');
  },
  rovine(g, W, H, r, opts = {}) {
    groundShadow(g, 32, H - 4, 30, 4);
    rect(g, 4, H - 22, 56, 18, '#bfae8a');
    speckle(g, r, 50, ['#a8987a', '#d2c4a2'], 4, H - 22, 56, 18);
    flatWall(g, 2, H - 14, 22, H - 6, SANDST, 51, { bw: 5, bh: 3 });
    flatWall(g, 42, H - 18, 62, H - 9, SANDST, 52, { bw: 5, bh: 3 });
    const column = (x, top, bottom, broken) => {
      if (!broken) { rect(g, x - 2, top - 5, 11, 5, SANDST.outline); rect(g, x - 1, top - 4, 9, 3, SANDST.light); rect(g, x - 1, top - 2, 9, 1, SANDST.dark); }
      rect(g, x - 1, top, 9, bottom - top, SANDST.outline);
      for (let k = 0; k < 7; k++) rect(g, x + k, top, 1, bottom - top, [SANDST.light, SANDST.light, SANDST.mid, SANDST.light, SANDST.mid, SANDST.dark, SANDST.dark][k]);
      if (broken) for (let k = 0; k < 7; k++) if (hash2(k, x, 3) < 0.5) g.clearRect(x + k, top, 1, 2);
      rect(g, x - 2, bottom, 11, 3, SANDST.outline); rect(g, x - 1, bottom, 9, 2, SANDST.mid);
    };
    if (!opts.noColumns) {
      column(18, 10, H - 12, false);
      column(36, 12, H - 11, false);
      column(52, H - 34, H - 14, true);
    }
    for (let k = 0; k < 4; k++) { const x = 6 + Math.floor(r() * 50), y = H - 8 + Math.floor(r() * 4); rect(g, x, y, 5, 3, SANDST.outline); rect(g, x, y, 4, 2, SANDST.mid); }
  },
  terme(g, W, H, r) {
    SPRITES.rovine(g, W, H, r, { noColumns: true });
    const brick = { light: '#d08a6a', mid: '#b0664a', dark: '#8a4a34', mortar: '#e0cdb0', outline: '#4a2a1e' };
    flatWall(g, 6, 6, 58, 26, brick, 61, { bw: 4, bh: 2 });
    for (const ax of [18, 40]) for (let y = 12; y < 27; y++) {
      const hw = y < 16 ? Math.round(5 * Math.sqrt(1 - ((16 - y) / 4.5) ** 2)) : 5;
      rect(g, ax - hw, y, hw * 2, 1, DARK);
    }
    rect(g, 10, 28, 44, 14, SANDST.outline); rect(g, 11, 29, 42, 12, '#5fc0d4');
    rect(g, 14, 31, 10, 1, '#a8e6f0'); rect(g, 32, 36, 12, 1, '#a8e6f0');
  },
  villaggio(g, W, H, r) {
    const huts = [[15, 18], [40, 14], [65, 19], [26, 38], [55, 38]];
    for (const [cx, cy] of huts) {
      ellipseFill(g, cx, cy + 3, 11, 7, STONE.outline);
      ellipseFill(g, cx, cy + 2, 10, 6, STONE.dark);
      ellipseFill(g, cx, cy, 10, 6, STONE.outline);
      ellipseFill(g, cx, cy, 9, 5, STONE.mid);
      for (let a = 0; a < 24; a++) {
        const t = (a / 24) * Math.PI * 2;
        px(g, Math.round(cx + Math.cos(t) * 8.5), Math.round(cy + Math.sin(t) * 4.6), a % 2 ? STONE.light : STONE.mortar);
      }
      ellipseFill(g, cx, cy, 6, 3, '#8f7c5c');
      speckle(g, r, 6, ['#7a6a4c', '#a08c6a'], cx - 5, cy - 2, 10, 4);
      rect(g, cx - 1, cy + 4, 3, 2, '#8f7c5c');
    }
  },
  menhir(g, W, H, r) {
    const xs = [3, 15, 27, 39, 51];
    xs.forEach((x, k) => {
      const h = 18 + Math.floor(hash2(k, 7, 9) * 18), bot = H - 3 - (k % 2);
      groundShadow(g, x + 5, bot, 6, 1);
      for (let y = bot - h; y <= bot; y++) {
        const t = (y - (bot - h)) / 5;
        const hw = t < 1 ? Math.round(4.5 * Math.sqrt(t)) : 4 + (y > bot - 4 ? 1 : 0);
        for (let xx = x + 5 - hw; xx <= x + 5 + hw; xx++) {
          let col = xx < x + 4 ? '#c4bcae' : xx > x + 6 ? '#8a8276' : '#a8a092';
          if (hash2(xx, y, k) < 0.07) col = '#c8c070';
          if (xx === x + 5 - hw || xx === x + 5 + hw || y === bot - h) col = '#4a453f';
          px(g, xx, y, col);
        }
      }
    });
  },
  chiesa(g, W, H, r) {
    const BW = '#ebe5d6', BK = '#3d3a37', OUT = '#24211e';
    const stripe = (y) => (Math.floor(y / 4) % 2 ? BK : BW);
    groundShadow(g, 24, H - 3, 23, 3);
    // bell tower (behind, right)
    for (let y = 2; y < H - 10; y++) for (let x = 32; x <= 46; x++) px(g, x, y, x === 32 || x === 46 ? OUT : stripe(y));
    rect(g, 31, 0, 17, 3, OUT); rect(g, 32, 1, 15, 1, '#c05e36');
    for (const wy of [10, 26]) { rect(g, 35, wy, 3, 7, DARK); rect(g, 41, wy, 3, 7, DARK); }
    // facade with gable
    for (let y = 30; y < H - 1; y++) {
      for (let x = 2; x <= 36; x++) {
        if (y < 42) { const hw = ((y - 30) / 12) * 17; if (Math.abs(x - 19) > hw) continue; if (Math.abs(x - 19) > hw - 1) { px(g, x, y, OUT); continue; } }
        px(g, x, y, x === 2 || x === 36 || y === H - 2 ? OUT : stripe(y));
      }
    }
    // portico arches + rose window
    for (const ax of [9, 19, 29]) for (let y = H - 16; y < H - 2; y++) {
      const hw = y < H - 12 ? Math.round(3 * Math.sqrt(Math.max(0, 1 - ((H - 12 - y) / 4) ** 2))) : 3;
      rect(g, ax - hw, y, hw * 2 + 1, 1, DARK);
    }
    ellipseFill(g, 19, 48, 3, 3, OUT); ellipseFill(g, 19, 48, 2, 2, '#7a5a8a');
    rect(g, 1, H - 18, 37, 2, OUT);
  },
  rocce(g, W, H, r) {
    groundShadow(g, 24, H - 3, 22, 3);
    blob(g, [{ x: 36, y: 40, rx: 11, ry: 13 }], GRANITE, r, { w: 48, h: 56 });
    blob(g, [{ x: 18, y: 41, rx: 6, ry: 12 }], GRANITE, r, { w: 48, h: 56 });
    blob(g, [{ x: 18, y: 22, rx: 16, ry: 9 }, { x: 22, y: 19, rx: 10, ry: 7 }], GRANITE, r, { w: 48, h: 56 });
    for (const [x, y, w, h] of [[12, 22, 4, 3], [22, 24, 3, 2], [33, 38, 4, 4], [38, 46, 3, 3], [17, 40, 2, 3]]) { rect(g, x, y, w, h, '#5a544c'); rect(g, x, y, w, 1, '#403b35'); }
  },
  giganti(g, W, H, r) {
    const L = { light: '#ece4d0', mid: '#d6ccb4', dark: '#b0a68e', outline: '#4e483e' };
    const statue = (x, type) => {
      const bot = H - 6;
      groundShadow(g, x + 6, H - 3, 7, 2);
      rect(g, x - 1, bot, 15, 5, L.outline); rect(g, x, bot, 13, 4, '#9a917f');
      // legs + body
      rect(g, x + 2, bot - 14, 9, 14, L.outline); rect(g, x + 3, bot - 13, 3, 13, L.mid); rect(g, x + 7, bot - 13, 3, 13, L.dark);
      rect(g, x + 1, bot - 36, 11, 23, L.outline); rect(g, x + 2, bot - 35, 9, 21, L.mid); rect(g, x + 2, bot - 35, 3, 21, L.light);
      rect(g, x + 2, bot - 22, 9, 2, L.dark);
      // head with concentric-circle eyes
      rect(g, x + 2, bot - 47, 9, 12, L.outline); rect(g, x + 3, bot - 46, 7, 10, L.light);
      for (const ex of [x + 4, x + 8]) { px(g, ex - 1, bot - 42, L.outline); px(g, ex, bot - 43, L.outline); px(g, ex, bot - 41, L.outline); px(g, ex + 1, bot - 42, L.outline); px(g, ex, bot - 42, L.light); }
      rect(g, x + 6, bot - 41, 1, 3, L.dark);
      if (type === 'pugile') { rect(g, x - 2, bot - 52, 17, 5, L.outline); rect(g, x - 1, bot - 51, 15, 3, L.mid); rect(g, x - 1, bot - 51, 15, 1, L.light); rect(g, x + 11, bot - 48, 2, 16, L.outline); }
      if (type === 'arciere') { for (let k = 0; k < 18; k++) px(g, x + 12 - Math.round(Math.sin((k / 17) * Math.PI) * 2), bot - 38 + k, '#6a5a44'); rect(g, x + 1, bot - 30, 11, 2, L.dark); }
      if (type === 'guerriero') { ellipseFill(g, x + 4, bot - 25, 5, 6, L.outline); ellipseFill(g, x + 4, bot - 25, 4, 5, L.light); px(g, x + 4, bot - 25, L.dark); }
    };
    statue(2, 'arciere'); statue(18, 'pugile'); statue(34, 'guerriero');
  },
  maschera(g, W, H, r) {
    groundShadow(g, 16, H - 3, 12, 2);
    rect(g, 5, H - 10, 22, 9, STONE.outline); rect(g, 6, H - 9, 20, 7, STONE.mid); rect(g, 6, H - 9, 20, 2, STONE.light);
    // legs
    rect(g, 11, H - 18, 4, 8, '#2a2018'); rect(g, 17, H - 18, 4, 8, '#2a2018');
    // sheepskin mastruca with bells
    blob(g, [{ x: 16, y: 30, rx: 10, ry: 13 }], { outline: '#120d09', dark: '#2a2018', mid: '#3a2c20', light: '#4e3c2c' }, r, { w: 32, h: 60 });
    for (let k = 0; k < 30; k++) px(g, 8 + Math.floor(r() * 16), 20 + Math.floor(r() * 20), '#5a4634');
    for (const [x, y] of [[8, 22], [24, 22], [7, 28], [25, 28], [9, 34], [23, 34]]) { ellipseFill(g, x, y, 2, 2, '#5a4220'); px(g, x, y, '#c8a04a'); px(g, x - 1, y - 1, '#e0c070'); }
    // headscarf + black wooden mask
    blob(g, [{ x: 16, y: 11, rx: 7, ry: 8 }], { outline: '#1a120c', dark: '#4a2e1e', mid: '#5e3a26', light: '#74492f' }, r, { w: 32, h: 60 });
    rect(g, 12, 8, 8, 11, '#0f0c0a'); rect(g, 13, 9, 6, 9, '#1e1814');
    rect(g, 13, 11, 2, 1, '#3a302a'); rect(g, 17, 11, 2, 1, '#3a302a');
    px(g, 13, 12, '#000'); px(g, 18, 12, '#000'); rect(g, 15, 12, 2, 4, '#3a302a'); rect(g, 14, 16, 4, 1, '#000');
  },
  murales(g, W, H, r) {
    groundShadow(g, 24, H - 3, 23, 2);
    rect(g, 0, 6, 48, H - 8, '#3b2a1a'); rect(g, 1, 7, 46, H - 10, '#ece6d8');
    rect(g, 0, 3, 48, 4, '#8a3d22'); rect(g, 0, 3, 48, 1, '#c05e36');
    ellipseFill(g, 38, 14, 4, 4, '#e8a030');
    rect(g, 2, 22, 44, 3, '#c0302a');
    rect(g, 4, 23, 2, 1, '#fff'); rect(g, 8, 23, 3, 1, '#fff'); rect(g, 13, 23, 2, 1, '#fff'); rect(g, 17, 23, 4, 1, '#fff');
    const cols = ['#2a4a8a', '#3a7a3a', '#8a2a2a', '#2a2a2a', '#6a3a8a'];
    for (let k = 0; k < 5; k++) {
      const x = 4 + k * 8, c = cols[k];
      ellipseFill(g, x + 2, 11, 2, 2, '#c68a5a');
      rect(g, x, 13, 5, 7, c); rect(g, x + (k % 2 ? 5 : -1), 13 + (k % 3), 1, 4, c);
    }
    rect(g, 4, 28, 40, H - 31, '#d6cdb8');
    for (let k = 0; k < 6; k++) rect(g, 6 + k * 6, 29 + (k % 2), 4, 2, cols[k % 5]);
  },
  gola(g, W, H, r) {
    const pal = LIME;
    blob(g, [{ x: 10, y: 40, rx: 14, ry: 40 }, { x: 4, y: 60, rx: 10, ry: 22 }], pal, r, { w: 64, h: 80 });
    blob(g, [{ x: 54, y: 40, rx: 14, ry: 40 }, { x: 60, y: 60, rx: 10, ry: 22 }], pal, r, { w: 64, h: 80 });
    for (let x = 0; x < 64; x++) {
      if (x > 20 && x < 44) continue;
      if (hash2(x, 1, 3) < 0.4) for (let y = 6 + Math.floor(hash2(x, 2, 3) * 20); y < 74; y += 1) if (hash2(x, y >> 3, 4) < 0.6) px(g, x, y, x < 32 ? '#bdb5a5' : '#a39a89');
    }
    // the dark gorge between the walls
    for (let y = 0; y < H; y++) {
      const hw = 2 + Math.round((y / H) * 6);
      rect(g, 32 - hw, y, hw * 2, 1, shade('#3a4a52', -0.6 + (y / H) * 0.5));
    }
    for (const [x, y] of [[27, 70], [35, 73], [31, 66]]) blob(g, [{ x, y, rx: 4, ry: 3 }], { outline: '#6b665e', dark: '#cfcac0', mid: '#e6e2da', light: '#f6f4ef' }, r, { w: 64, h: 80 });
  },
  vetta(g, W, H, r) {
    groundShadow(g, 16, H - 3, 13, 2);
    const rows = [[4, H - 7], [3, H - 13], [2, H - 19], [1, H - 24]];
    rows.forEach(([n, y], k) => {
      for (let i = 0; i < n; i++) {
        const x = 16 - n * 3.5 + i * 7 + 3.5;
        blob(g, [{ x, y, rx: 4.2, ry: 3.4 }], { outline: '#3a352f', dark: '#7a7268', mid: '#9c9488', light: '#bdb5a9' }, r, { w: 32, h: 40 });
      }
    });
    rect(g, 16, 2, 1, 12, '#3b2a1a');
    rect(g, 17, 2, 7, 4, '#b8322a'); rect(g, 17, 2, 7, 1, '#d84a3a');
  },
  sorgente(g, W, H, r) {
    blob(g, [{ x: 24, y: 12, rx: 22, ry: 11 }], LIME, r, { w: 48, h: 40 });
    rect(g, 22, 8, 3, 12, '#2a2a2e'); px(g, 23, 7, '#2a2a2e');
    ellipseFill(g, 24, 28, 21, 9, LIME.outline);
    ellipseFill(g, 24, 28, 20, 8, '#3ab0b8');
    ellipseFill(g, 24, 28, 16, 6, '#4cc3c9');
    ellipseFill(g, 24, 26, 6, 2, '#7ad8da');
    rect(g, 14, 30, 6, 1, '#a8eeee'); rect(g, 30, 32, 5, 1, '#a8eeee');
    for (const [x, y] of [[5, 27], [43, 27], [10, 34], [38, 34], [24, 37]]) blob(g, [{ x, y, rx: 3.5, ry: 2.5 }], { outline: '#5a544c', dark: '#a39a8d', mid: '#c2b9ac', light: '#dad3c7' }, r, { w: 48, h: 40 });
  },
  spiaggia(g, W, H, r) {
    groundShadow(g, 8, H - 2, 6, 1);
    rect(g, 7, 9, 2, H - 10, '#4a3020');
    rect(g, 1, 1, 14, 10, '#3b2a1a'); rect(g, 2, 2, 12, 8, '#a67844'); rect(g, 2, 2, 12, 1, '#c39158');
    // little quartz grains on the sign
    for (const [x, y, c] of [[4, 5, '#ffffff'], [6, 6, '#f4b8c8'], [8, 5, '#b8e8c8'], [10, 6, '#ffffff'], [5, 7, '#f4b8c8'], [9, 7, '#d8e8f8']]) px(g, x, y, c);
  },
  castello(g, W, H, r) {
    const pal = SANDST;
    groundShadow(g, 40, H - 3, 38, 4);
    const merlons = (x0, x1, y) => {
      for (let x = x0; x + 3 <= x1 + 1; x += 6) { rect(g, x, y, 4, 5, pal.outline); rect(g, x + 1, y + 1, 2, 4, pal.light); }
    };
    // curtain wall with the gate
    flatWall(g, 24, 44, 56, H - 2, pal, 33, { ragged: false });
    merlons(25, 55, 39);
    ellipseFill(g, 40, H - 19, 6, 5, pal.outline);
    rect(g, 34, H - 19, 12, 17, pal.outline);
    ellipseFill(g, 40, H - 19, 5, 4, DARK);
    rect(g, 35, H - 19, 10, 17, DARK);
    rect(g, 36, H - 14, 8, 1, '#4a3020'); rect(g, 36, H - 9, 8, 1, '#4a3020');
    // two square towers
    flatWall(g, 4, 20, 26, H - 2, pal, 31, { ragged: false });
    merlons(4, 26, 15);
    flatWall(g, 54, 28, 76, H - 2, pal, 32, { ragged: false });
    merlons(54, 76, 23);
    for (const [x, y] of [[14, 32], [14, 52], [64, 40], [64, 60]]) { rect(g, x, y, 3, 7, pal.outline); rect(g, x + 1, y + 1, 1, 5, DARK); }
    // banner
    rect(g, 15, 1, 1, 15, '#3b2a1a');
    rect(g, 16, 2, 9, 6, '#b8322a'); rect(g, 16, 2, 9, 1, '#d84a3a'); rect(g, 19, 4, 3, 2, '#f2e2b0');
    grassTufts(g, r, 2, 78, H - 2);
  },
  torre(g, W, H, r) {
    const pal = LIME;
    groundShadow(g, 16, H - 3, 14, 2);
    cone(g, 16, 16, H - 2, 24, 30, pal, 41, { ruined: false });
    // gallery and merlons on top
    rect(g, 2, 11, 28, 6, pal.outline); rect(g, 3, 12, 26, 4, pal.light); rect(g, 3, 15, 26, 1, pal.dark);
    for (let x = 3; x < 28; x += 5) { rect(g, x, 6, 4, 5, pal.outline); rect(g, x + 1, 7, 2, 4, pal.light); }
    // high door with a rope ladder, and a slit window
    rect(g, 13, 38, 7, 10, pal.outline); rect(g, 14, 39, 5, 9, DARK);
    for (let y = 48; y < H - 2; y++) { px(g, 14, y, '#6a4a2c'); px(g, 18, y, '#6a4a2c'); if (y % 4 === 0) rect(g, 14, y, 5, 1, '#8a6a42'); }
    rect(g, 8, 24, 2, 6, DARK); rect(g, 23, 28, 2, 6, DARK);
    // smoke signal
    for (const [x, y, c] of [[22, 3, '#d8d4cc'], [24, 1, '#c8c4bc'], [21, 0, '#e8e4dc'], [25, 4, '#bdb8ae']]) rect(g, x, y, 2, 2, c);
  },
  miniera(g, W, H, r) {
    groundShadow(g, 32, H - 3, 30, 3);
    const steel = '#3a3f46', steelL = '#6a7078';
    const line = (x0, y0, x1, y1, c) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 0; k <= n; k++) px(g, Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), c);
    };
    // headframe (castelletto) with the winding wheel
    line(38, H - 14, 46, 9, steel); line(39, H - 14, 47, 9, steelL);
    line(58, H - 14, 50, 9, steel); line(57, H - 14, 49, 9, steelL);
    for (let y = 16; y < H - 14; y += 8) { const t = (y - 9) / (H - 23); line(Math.round(46 - t * 8), y, Math.round(50 + t * 8), y, steel); }
    line(40, H - 22, 56, 24, steel); line(56, H - 22, 40, 24, steel);
    ellipseFill(g, 48, 8, 6, 6, steel); ellipseFill(g, 48, 8, 4, 4, '#9aa0a8'); ellipseFill(g, 48, 8, 1, 1, steel);
    // gallery mouth with timber frame, rails and a cart
    rect(g, 41, H - 16, 14, 14, '#4a3020'); rect(g, 43, H - 14, 10, 12, DARK);
    rect(g, 40, H - 2, 18, 1, '#6a6a6a'); rect(g, 40, H - 4, 18, 1, '#6a6a6a');
    rect(g, 56, H - 9, 7, 5, '#5a5f66'); rect(g, 56, H - 9, 7, 1, '#8a9098'); rect(g, 57, H - 10, 5, 1, '#6e5a48');
    px(g, 57, H - 4, '#222'); px(g, 61, H - 4, '#222');
    // brick building with chimney
    rect(g, 6, 8, 6, 28, '#4a2e1e'); rect(g, 7, 8, 4, 28, '#9a5a3e'); rect(g, 6, 6, 6, 3, '#3a2418');
    rect(g, 7, 2, 3, 3, '#b8b4ac'); rect(g, 9, 0, 3, 2, '#d0ccc4');
    rect(g, 0, 32, 36, 6, '#5a2e22'); rect(g, 1, 32, 34, 2, '#8a4a32');
    flatWall(g, 2, 38, 32, H - 2, TRACHYTE, 51, { ragged: false, bw: 4, bh: 3 });
    for (const x of [6, 14, 24]) { rect(g, x, 43, 4, 7, TRACHYTE.outline); rect(g, x + 1, 44, 2, 6, '#2a3a4a'); }
    grassTufts(g, r, 0, 36, H - 2);
  },
};

export const LANDMARK_EXTRA = {
  nuraghe: 40, nuraghe_complex: 48, nuraghe_red: 48, pozzo: 8, fonte: 16, villaggio: 8, tomba: 40, altare: 16,
  domus: 16, grotta: 24, rovine: 32, terme: 16, giganti: 48, menhir: 24, chiesa: 48, rocce: 24, maschera: 40,
  murales: 24, gola: 48, vetta: 24, sorgente: 8, spiaggia: 8, castello: 48, torre: 48, miniera: 40,
};

export function buildLandmarkArt() {
  const out = {};
  for (const kind of Object.keys(SPRITES)) {
    const [fw, fh] = LANDMARK_FOOT[kind];
    const W = fw * 16, H = fh * 16 + LANDMARK_EXTRA[kind];
    const [c, g] = makeCanvas(W, H);
    SPRITES[kind](g, W, H, mulberry32(kind.length * 977 + kind.charCodeAt(0)));
    out[kind] = c;
  }
  return out;
}
