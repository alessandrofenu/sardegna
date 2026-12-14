// Nuragic-style character sprites built from layered string pixel-maps.
// Sheet: 3 frames (stand, walkA, walkB) x 4 rows (down, left, right, up), each 16x24.
import { makeCanvas, drawMap, shade } from './pixel.js';
import { APPEARANCE, ARCHETYPES } from '../data/archetypes.js';

export const FRAME_W = 16, FRAME_H = 24;
export const DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };

const L = (start, rows) => ({ start, rows });

const HEAD = {
  down: L(3, [
    '.....OOOOOO.....',
    '....OSSSSSSO....',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OSSESSESSO...',
    '...OSSESSESSO...',
    '...OsSSSSSSsO...',
    '....OssSSssO....',
  ]),
  up: L(3, [
    '.....OOOOOO.....',
    '....OSSSSSSO....',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OsSSSSSSsO...',
    '....OssSSssO....',
  ]),
  left: L(3, [
    '.....OOOOOO.....',
    '....OSSSSSSO....',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '...OSSSSSSSSO...',
    '..OSSESSSSSSO...',
    '...OSESSSSSSO...',
    '...OsSSSSSSsO...',
    '....OssSSssO....',
  ]),
};

const BODY = {
  down: L(12, [
    '...OOTTsSTTOO...',
    '..OTTTTTTTTTTO..',
    '..OTOTTTTTTOTO..',
    '..OTOTTTTTTOTO..',
    '..OSOBBBBBBOSO..',
    '..OOOTTTTTTOOO..',
    '....OTTTTTTO....',
    '....OttttttO....',
  ]),
  up: L(12, [
    '...OOTTTTTTOO...',
    '..OTTTTTTTTTTO..',
    '..OTOTTTTTTOTO..',
    '..OTOTTTTTTOTO..',
    '..OSOBBBBBBOSO..',
    '..OOOTTTTTTOOO..',
    '....OTTTTTTO....',
    '....OttttttO....',
  ]),
  left: L(12, [
    '....OOTTTTOO....',
    '...OTTTTTTTTO...',
    '...OTTTOTTTTO...',
    '...OTTTOTTTTO...',
    '...OBBSOBBBBO...',
    '...OTTOOTTTTO...',
    '....OTTTTTTO....',
    '....OttttttO....',
  ]),
};

const LEGS = {
  front: [
    L(20, ['....OssOOssO....', '....OssOOssO....', '....OFFOOFFO....', '.....OO..OO.....']),
    L(20, ['....OssOOssO....', '....OssOOFFO....', '....OFFO.OO.....', '.....OO.........']),
    L(20, ['....OssOOssO....', '....OFFOOssO....', '.....OO.OFFO....', '.........OO.....']),
  ],
  side: [
    L(20, ['.....OssssO.....', '.....OssssO.....', '....OFFFFFO.....', '....OOOOOO......']),
    L(20, ['....OssOssO.....', '...OssO.OssO....', '..OFFO...OFFO...', '...OO.....OO....']),
    L(20, ['.....OsssO......', '....OssOssO.....', '...OFFO.OFFO....', '....OO...OO.....']),
  ],
};

const HAIR = {
  corti: {
    down: [L(3, ['.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '...OHhHHHHhHO...', '....H......H....'])],
    up: [L(3, ['.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '...OHHHHHHHHO...', '...OHHHHHHHHO...', '...OHHHHHHHHO...', '...OhHHHHHHhO...', '...OhhhhhhhhO...'])],
    left: [L(3, ['.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '...OhHHHHHHHO...', '.......HHHHHO...', '........HHHHO...', '.........hHHO...', '..........hhO...'])],
  },
  lunghi: {
    down: [L(7, ['..OHH......HHO..', '..OH........HO..', '..OH........HO..', '..OH........HO..', '..OHh......hHO..', '..Ohh......hhO..'])],
    up: [L(10, ['...OHHHHHHHHO...', '...OHHHHHHHHO...', '...OHHHHHHHHO...', '...OhHHHHHHhO...', '....OhhhhhhO....'])],
    left: [L(9, ['.........HHHO...', '.........HHHHO..', '.........HHHHO..', '..........hHHO..', '..........OhhO..'])],
  },
  treccia: {
    down: [L(8, ['............HO..', '............hO..', '............HO..', '............hO..', '............HO..', '............hO..', '............RO..', '............HO..'])],
    up: [L(11, ['.......HH.......', '.......hh.......', '.......HH.......', '.......hh.......', '.......RR.......', '.......HH.......', '........H.......'])],
    left: [L(10, ['...........HO...', '...........hHO..', '............HO..', '............hO..', '............RO..', '............HO..'])],
  },
  rasati: {
    down: [L(3, ['.....OOOOOO.....', '....OhhhhhhO....'])],
    up: [L(3, ['.....OOOOOO.....', '....OhhhhhhO....', '...OhhhhhhhhO...', '...OhhhhhhhhO...'])],
    left: [L(3, ['.....OOOOOO.....', '....OhhhhhhO....', '...OShhhhhhhO...'])],
  },
};
// long hair and braid also include the short-hair top
for (const k of ['lunghi', 'treccia']) for (const d of ['down', 'up', 'left']) HAIR[k][d] = [...HAIR.corti[d], ...HAIR[k][d]];

const ELMO = L(0, ['KK............KK', '.KK..........KK.', '..KkOOOOOOOOkK..', '...OYYYYYYYYO...', '...OYyYYYYYYO...', '...OyyyyyyyyO...']);
const BERRITTA = L(1, ['.....OOOOO......', '....ODDDDDOO....', '...ODDDDDDDDO...', '...ODDDDDDDDDO..', '...OddddddddDO..', '............DO..', '............dO..', '.............O..']);
const HEADGEAR = {
  nessuno: { down: [], up: [], left: [] },
  elmo: { down: [ELMO], up: [ELMO], left: [ELMO] },
  berritta: { down: [BERRITTA], up: [BERRITTA], left: [BERRITTA] },
  fascia: {
    down: [L(5, ['...ORRRRRRRRO...'])],
    up: [L(5, ['...ORRRRRRRRO...', '.......RR.......', '......R..R......'])],
    left: [L(5, ['...ORRRRRRRRO...', '............RR..', '.............R..'])],
  },
  cappuccio: {
    down: [L(2, ['.....OOOOOO.....', '....OCCCCCCO....', '...OCCCCCCCCO...', '..OCCCCCCCCCCO..', '..OCcSSSSSScCO..', '..OCc......cCO..', '..OCc......cCO..', '..OCc......cCO..', '..OCc......cCO..', '..OCCc....cCCO..', '...OCCCCCCCCO...'])],
    up: [L(2, ['.....OOOOOO.....', '....OCCCCCCO....', '...OCCCCCCCCO...', '..OCCCCCCCCCCO..', '..OCCCCCCCCCCO..', '..OCCCCCCCCCCO..', '..OCCCCCCCCCCO..', '..OCCCCCCCCCCO..', '..OcCCCCCCCCcO..', '..OccCCCCCCccO..', '...OccccccccO...'])],
    left: [L(2, ['.....OOOOOO.....', '....OCCCCCCO....', '...OCCCCCCCCO...', '..OCCCCCCCCCCO..', '..OCcSSSCCCCCO..', '...Oc...cCCCCO..', '........cCCCCO..', '........cCCCCO..', '........cCCCCO..', '....O..cCCCCCO..', '....OCCCCCCCO...'])],
  },
};

const CLOAK = {
  down: L(14, ['.OC..........CO.', '.OC..........CO.', '.Oc..........cO.', '.Oc..........cO.', '.Oc..........cO.', '.Occ........ccO.', '..OO........OO..']),
  up: L(12, ['...OCCCCCCCCO...', '..OCCCCCCCCCCO..', '..OCCCCCCCCCCO..', '..OCCCCCCCCCCO..', '..OSOCCCCCCOSO..', '...OCCCCCCCCO...', '...OcCCCCCCcO...', '...OccccccccO...', '....OOOOOOOO....']),
  left: L(12, ['...........CO...', '............CO..', '............CCO.', '............CCO.', '............cCO.', '............cCO.', '...........ccCO.', '...........cccO.', '............OOO.']),
};

// Items are drawn procedurally into a char grid so they can be mirrored like the maps.
function grid() { return Array.from({ length: 24 }, () => Array(16).fill('.')); }
function gridLayer(gr) { return L(0, gr.map((r) => r.join(''))); }
function put(gr, x, y, ch) { if (x >= 0 && x < 16 && y >= 0 && y < 24) gr[y][x] = ch; }

function itemLayers(item, dir) {
  const gr = grid();
  const before = grid(); // drawn before the body (behind)
  if (item === 'sword') {
    if (dir === 'down' || dir === 'up') {
      const sx = dir === 'down' ? 2 : 13;
      put(gr, sx, 6, 'M');
      for (let y = 7; y <= 14; y++) { put(gr, sx, y, 'M'); put(gr, sx + (dir === 'down' ? 1 : -1), y, 'm'); }
      for (let x = sx - 1; x <= sx + 2; x++) put(gr, dir === 'down' ? x : x - 1, 15, 'Y');
      put(gr, sx, 16, 'W'); put(gr, sx, 17, 'w');
      const shield = ['....OOO.', '...OYYYO', '...OYyYO', '...OYYYO', '...OYYYO', '....OOO.'];
      shield.forEach((row, i) => [...row].forEach((ch, j) => { if (ch !== '.') put(gr, dir === 'down' ? 8 + j : 7 - j, 12 + i, ch); }));
    } else {
      const shield = ['.OOOO.', 'OYYYYO', 'OYyyYO', 'OYYYYO', 'OYYYYO', '.OOOO.'];
      shield.forEach((row, i) => [...row].forEach((ch, j) => { if (ch !== '.') put(gr, 3 + j, 13 + i, ch); }));
      for (let y = 4; y <= 11; y++) put(before, 13, y, 'M');
      put(before, 12, 12, 'Y'); put(before, 13, 12, 'Y'); put(before, 14, 12, 'Y');
    }
  } else if (item === 'bow') {
    if (dir === 'down' || dir === 'up') {
      const right = dir === 'down';
      for (let y = 9; y <= 21; y++) {
        const t = (y - 9) / 12;
        const bx = Math.round(Math.sin(Math.PI * t) * 1.4);
        put(gr, right ? 14 + bx : 1 - bx, y, 'W');
        if (y > 9 && y < 21) put(gr, right ? 13 : 2, y, 'K');
      }
      if (dir === 'down') { for (let k = 0; k < 5; k++) put(gr, 5 + k, 12 + k, 'w'); }
      else {
        for (let y = 10; y <= 17; y++) { put(gr, 9, y, 'O'); put(gr, 10, y, 'W'); put(gr, 11, y, 'w'); put(gr, 12, y, 'O'); }
        put(gr, 10, 9, 'R'); put(gr, 11, 9, 'K'); put(gr, 10, 8, 'R'); put(gr, 11, 8, 'R');
      }
    } else {
      for (let y = 9; y <= 21; y++) {
        const t = (y - 9) / 12;
        const bx = Math.round(Math.sin(Math.PI * t) * 1.4);
        put(gr, 3 - bx, y, 'W');
        if (y > 9 && y < 21) put(gr, 4, y, 'K');
      }
      for (let y = 9; y <= 16; y++) put(before, 12, y, 'W');
      put(before, 12, 8, 'R'); put(before, 13, 8, 'R');
    }
  } else if (item === 'staff') {
    const sx = dir === 'down' ? 13 : dir === 'up' ? 2 : 3;
    for (let y = 4; y <= 22; y++) put(gr, sx, y, y % 3 === 0 ? 'w' : 'W');
    const dirx = dir === 'up' ? -1 : 1;
    put(gr, sx, 3, 'Y'); put(gr, sx + dirx, 2, 'Y'); put(gr, sx + 2 * dirx, 3, 'Y'); put(gr, sx + 2 * dirx, 4, 'y');
    put(gr, sx + dirx, 3, 'G');
  }
  return { front: gridLayer(gr), back: gridLayer(before) };
}

export function paletteFor(cfg) {
  const skin = APPEARANCE.skin[cfg.skin].c;
  const hair = APPEARANCE.hairColor[cfg.hairColor].c;
  const tunic = APPEARANCE.tunic[cfg.tunic].c;
  const cloak = APPEARANCE.cloak[cfg.cloak].c || shade(tunic, -0.3);
  return {
    O: '#2b1d14', S: skin, s: shade(skin, -0.18), E: '#1d1a2b',
    H: hair, h: shade(hair, -0.3), T: tunic, t: shade(tunic, -0.25), B: '#5a3a1e',
    C: cloak, c: shade(cloak, -0.3), F: '#4a3020', Y: '#c8913a', y: '#8a5f22',
    K: '#efe3c2', k: '#c9b98f', M: '#e3e8ee', m: '#8c96a0', W: '#8a5a2e', w: '#5e3d1f',
    R: '#b8322a', D: '#2c2622', d: '#171310', G: '#7fe8ff',
  };
}

export function buildCharacterSheet(cfg, { noItem = false } = {}) {
  const pal = paletteFor(cfg);
  const hasCloak = !!APPEARANCE.cloak[cfg.cloak].c;
  const hairStyle = APPEARANCE.hairStyle[cfg.hairStyle].id;
  const hg = APPEARANCE.headgear[cfg.headgear].id;
  const item = noItem ? null : ARCHETYPES[cfg.archetype].item;
  const [c, g] = makeCanvas(FRAME_W * 3, FRAME_H * 4);
  for (const [dir, row] of Object.entries(DIR_ROW)) {
    const d = dir === 'right' ? 'left' : dir;
    const mirror = dir === 'right';
    const items = item ? itemLayers(item, d) : null;
    for (let f = 0; f < 3; f++) {
      const ox = f * FRAME_W, oy = row * FRAME_H;
      const layers = [];
      if (items) layers.push(items.back);
      if (hasCloak && d !== 'up') layers.push(CLOAK[d]);
      layers.push(HEAD[d], BODY[d], (d === 'left' ? LEGS.side : LEGS.front)[f]);
      if (hasCloak && d === 'up') layers.push(CLOAK.up);
      if (hg !== 'cappuccio') layers.push(...HAIR[hairStyle][d]);
      layers.push(...HEADGEAR[hg][d]);
      if (items) layers.push(items.front);
      // a 1px bob on walking frames
      const bob = f === 0 ? 0 : 0;
      for (const ly of layers) drawMap(g, ly.rows, pal, ox, oy + ly.start + bob, mirror);
    }
  }
  return c;
}
