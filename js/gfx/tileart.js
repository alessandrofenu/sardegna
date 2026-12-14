// Procedural 16x16 tile art. art[tileId][variant][frame] -> canvas
import { makeCanvas, rect, px, speckle } from './pixel.js';
import { mulberry32 } from '../util/rng.js';
import { T } from '../world/tiles.js';

export const VARIANTS = 4;
export const WATER_FRAMES = 4;

function grassBase(g, r, base = '#74ad4b') {
  rect(g, 0, 0, 16, 16, base);
  speckle(g, r, 16, ['#66a040', '#68a242']);
  speckle(g, r, 8, ['#86bf59']);
}

function tuft(g, x, y, c = '#5a9638', hi = '#8cc760') {
  px(g, x, y + 1, c); px(g, x + 1, y, c); px(g, x + 2, y + 1, c); px(g, x + 1, y - 1, hi);
}

const DRAW = {
  [T.GRASS](g, r, v) {
    grassBase(g, r);
    if (v < 3) for (let k = 0; k < 2; k++) tuft(g, 1 + Math.floor(r() * 12), 2 + Math.floor(r() * 11));
  },
  [T.TALLGRASS](g, r, v) {
    rect(g, 0, 0, 16, 16, '#65a041');
    speckle(g, r, 10, ['#5a9638']);
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 4; k++) {
        const x = k * 4 + (row % 2) * 2 + Math.floor(r() * 2), y = 4 + row * 5;
        g.fillStyle = '#3f7a28'; g.fillRect(x, y - 3, 1, 4); g.fillRect(x + 2, y - 2, 1, 3);
        g.fillStyle = '#4f8f33'; g.fillRect(x + 1, y - 4, 1, 5);
        px(g, x + 1, y - 4, '#9bd16a');
      }
    }
  },
  [T.FLOWERS](g, r, v) {
    grassBase(g, r, '#7ab24f');
    const cols = [['#ffffff', '#f2d64b'], ['#f2d64b', '#c8862a'], ['#e889c0', '#ffffff'], ['#b796e6', '#f2d64b'], ['#ffffff', '#e5b93c']];
    const n = 3 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const [p, c] = cols[Math.floor(r() * cols.length)];
      const x = 1 + Math.floor(r() * 13), y = 1 + Math.floor(r() * 13);
      px(g, x, y + 1, '#4e8a32');
      px(g, x - 1, y, p); px(g, x + 1, y, p); px(g, x, y - 1, p); px(g, x, y, c);
    }
  },
  [T.HILL](g, r, v) {
    rect(g, 0, 0, 16, 16, '#5f9742');
    speckle(g, r, 18, ['#528a38', '#558c3a']);
    speckle(g, r, 8, ['#6ea64f']);
    if (v % 2 === 0) { const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11); px(g, x, y, '#a39d8e'); px(g, x + 1, y, '#8a8476'); }
    if (v < 2) tuft(g, 2 + Math.floor(r() * 10), 3 + Math.floor(r() * 10), '#4a8032', '#7cb459');
  },
  [T.FOREST](g, r, v) {
    rect(g, 0, 0, 16, 16, '#4a7d36');
    speckle(g, r, 20, ['#3e6b2d', '#406f2f']);
    speckle(g, r, 8, ['#5a8e40']);
    speckle(g, r, 5, ['#7a5a2e', '#8a6a38']);
  },
  [T.ROCK](g, r, v) {
    rect(g, 0, 0, 16, 16, '#a39a8d');
    speckle(g, r, 22, ['#968d80', '#9a9184']);
    speckle(g, r, 10, ['#b5ada1', '#b9b1a5']);
    g.fillStyle = '#80776b';
    let x = Math.floor(r() * 10) + 2, y = Math.floor(r() * 6) + 2;
    for (let k = 0; k < 5; k++) { g.fillRect(x, y, 1, 1); x += r() < 0.5 ? 1 : 0; y += 1; }
    if (v % 2) { const sx = Math.floor(r() * 12), sy = Math.floor(r() * 12) + 2; rect(g, sx, sy, 3, 2, '#8a8174'); rect(g, sx, sy, 2, 1, '#c2baae'); }
  },
  [T.CLIFF](g, r, v) {
    rect(g, 0, 0, 16, 16, '#7a7066');
    for (let x = 0; x < 16; x++) {
      if (r() < 0.35) { g.fillStyle = '#625951'; g.fillRect(x, Math.floor(r() * 4), 1, 8 + Math.floor(r() * 8)); }
      else if (r() < 0.25) { g.fillStyle = '#8d8378'; g.fillRect(x, Math.floor(r() * 6), 1, 4 + Math.floor(r() * 6)); }
    }
    rect(g, 0, 0, 16, 2, '#978d82');
    speckle(g, r, 6, ['#a59b8f'], 0, 0, 16, 4);
    rect(g, 0, 15, 16, 1, '#544c45');
  },
  [T.SAND](g, r, v) {
    rect(g, 0, 0, 16, 16, '#ead7a1');
    speckle(g, r, 18, ['#dcc58c', '#e0ca92']);
    speckle(g, r, 10, ['#f6ebc6']);
    if (v === 1) { const x = Math.floor(r() * 13) + 1, y = Math.floor(r() * 13) + 1; px(g, x, y, '#f0b8a0'); px(g, x + 1, y, '#e09a82'); }
    if (v === 2) { g.fillStyle = '#d6bf86'; const y = 4 + Math.floor(r() * 8); for (let x = 2; x < 13; x += 1) g.fillRect(x, y + (x % 4 === 0 ? 1 : 0), 1, 1); }
  },
  [T.PATH](g, r, v) {
    rect(g, 0, 0, 16, 16, '#d3ad70');
    speckle(g, r, 22, ['#c49c5f', '#c9a265']);
    speckle(g, r, 10, ['#e0bf86']);
    for (let k = 0; k < 2; k++) { const x = Math.floor(r() * 14), y = Math.floor(r() * 14); px(g, x, y, '#a78553'); px(g, x + 1, y, '#b8925a'); px(g, x, y - 1, '#e6c992'); }
  },
  [T.COBBLE](g, r, v) {
    rect(g, 0, 0, 16, 16, '#958b7e');
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 2;
      for (let col = -1; col < 4; col++) {
        const x = col * 4 + off, y = row * 4;
        const base = ['#bdb4a7', '#b6ad9f', '#c4bbaf'][Math.floor(r() * 3)];
        rect(g, x, y, 3, 3, base);
        px(g, x, y, '#d4ccc0'); px(g, x + 2, y + 2, '#a1978a');
      }
    }
  },
  [T.BRIDGE](g, r, v) {
    rect(g, 0, 0, 16, 16, '#9a6a3c');
    for (let y = 0; y < 16; y += 4) { rect(g, 0, y + 3, 16, 1, '#6f4a28'); rect(g, 0, y, 16, 1, '#b07d4a'); }
    for (let y = 1; y < 16; y += 4) { px(g, 2, y, '#4a3020'); px(g, 13, y, '#4a3020'); }
    speckle(g, r, 6, ['#8a5e34']);
  },
};

function waterTile(g, r, f, base, dark, light, extra) {
  rect(g, 0, 0, 16, 16, base);
  speckle(g, r, 10, [dark]);
  // drifting wave marks; same rng positions, shifted by frame
  const marks = [];
  for (let k = 0; k < 4; k++) marks.push([Math.floor(r() * 16), Math.floor(r() * 15)]);
  g.fillStyle = light;
  for (const [mx, my] of marks) {
    const x = (mx + f) % 16;
    g.fillRect(x, my, 3, 1);
    if (x > 13) g.fillRect(x - 16, my, 3, 1);
  }
  if (extra) extra(g, r, f);
}

const WATER = {
  [T.DEEP]: (g, r, f) => waterTile(g, r, f, '#2a6ea6', '#25639a', '#4a8fc8'),
  [T.SHALLOW]: (g, r, f) => waterTile(g, r, f, '#4aa3cb', '#4398c0', '#86d0ea'),
  [T.RIVER]: (g, r, f) => waterTile(g, r, f * 2, '#3f95c6', '#3888ba', '#7ec4e6'),
  [T.LAKE]: (g, r, f) => waterTile(g, r, f, '#3a88bd', '#347cb0', '#6db5de'),
  [T.MARSH]: (g, r, f) => waterTile(g, r, f, '#69a6a6', '#5f9a9a', '#9fd0cc', (gg, rr) => {
    for (let k = 0; k < 2; k++) {
      const x = 1 + Math.floor(rr() * 13), y = 4 + Math.floor(rr() * 10);
      gg.fillStyle = '#4e7d3a'; gg.fillRect(x, y - 3, 1, 4); gg.fillRect(x + 2, y - 2, 1, 3);
      px(gg, x, y - 4, '#7a5a2e');
    }
  }),
};

export function buildTileArt() {
  const art = [];
  for (const id of Object.values(T)) {
    art[id] = [];
    for (let v = 0; v < VARIANTS; v++) {
      art[id][v] = [];
      const frames = WATER[id] ? WATER_FRAMES : 1;
      for (let f = 0; f < frames; f++) {
        const [c, g] = makeCanvas(16, 16);
        const r = mulberry32(id * 7919 + v * 104729 + 17);
        if (WATER[id]) WATER[id](g, r, f * 4);
        else DRAW[id](g, r, v);
        art[id][v][f] = c;
      }
    }
  }
  return art;
}
