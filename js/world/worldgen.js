// Deterministic world generation from real geography. DOM-free: runs in the browser and in Node.
import { COLS, ROWS, SEED, SCALE, lonToX, latToY, kmToTiles } from '../config.js';
import { fbm, hash2, mulberry32 } from '../util/rng.js';
import { COAST, ISLANDS, MOUNTAINS, LOWLANDS, LAKES, RIVERS, REGIONS } from '../data/geography.js';
import { CITIES, SITES, ROUTES, VILLAGES } from '../data/places.js';
import { T, TILE_INFO, O, OBJ_INFO, LANDMARK_FOOT } from './tiles.js';
import { SHOP_ORDER } from '../data/foods.js';
import { MISSIONS, giverKey } from '../data/missions.js';

const WK = { NONE: 0, LAKE: 1, MARSH: 2, RIVER: 3 };
const HOUSE_GROUND = new Set([T.GRASS, T.TALLGRASS, T.FLOWERS, T.HILL, T.FOREST, T.SAND, T.ROCK]);

function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function generateWorld() {
  const t0 = Date.now();
  const W = COLS, H = ROWS, N = W * H;
  const idx = (x, y) => y * W + x;
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  const land = new Uint8Array(N);
  const wkind = new Uint8Array(N);
  const tiles = new Uint8Array(N);
  const obj = new Uint8Array(N);
  const elev = new Float32Array(N);
  const region = new Uint8Array(N);
  const reserved = new Uint8Array(N);
  const structAt = new Int16Array(N).fill(-1);
  const structures = [];
  const log = [];

  // ---------- 1. land mask from the coastline, with a noisy jitter for natural coasts.
  // The polygons are rasterised once (scanline, 4x supersampled), then each tile samples it at a jittered point.
  const SS = 4, MW = W * SS, MH = H * SS;
  const mask = new Uint8Array(MW * MH);
  const toXY = (p) => [lonToX(p[0]), latToY(p[1])];
  for (const pts of [COAST.map(toXY), ...ISLANDS.map((i) => i.poly.map(toXY))]) {
    const xs = [];
    for (let my = 0; my < MH; my++) {
      const py = (my + 0.5) / SS;
      xs.length = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py)) xs.push(((xj - xi) * (py - yi)) / (yj - yi) + xi);
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil(xs[k] * SS - 0.5)), b = Math.min(MW - 1, Math.floor(xs[k + 1] * SS - 0.5));
        for (let mx = a; mx <= b; mx++) mask[my * MW + mx] ^= 1;
      }
    }
  }
  const JF = 0.13 / SCALE, JA = 3.2 * Math.sqrt(SCALE);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const jx = (fbm(x * JF, y * JF, SEED + 1, 3) - 0.5) * JA;
      const jy = (fbm(x * JF, y * JF, SEED + 2, 3) - 0.5) * JA;
      const mx = Math.floor((x + 0.5 + jx) * SS), my = Math.floor((y + 0.5 + jy) * SS);
      if (mx >= 0 && my >= 0 && mx < MW && my < MH && mask[my * MW + mx]) land[idx(x, y)] = 1;
    }
  }

  // ---------- 2. lakes and stagni
  for (const L of LAKES) {
    const cx = lonToX(L.lon), cy = latToY(L.lat);
    const rx = kmToTiles(L.rx), ry = kmToTiles(L.ry);
    const a = (L.angle * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const R = Math.ceil(Math.max(rx, ry)) + 3;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) {
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        if (!inb(x, y) || !land[idx(x, y)]) continue;
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
        const d = (u / rx) ** 2 + (v / ry) ** 2;
        if (d < 1 + (fbm(x * 0.3, y * 0.3, SEED + 7, 2) - 0.5) * 0.7) wkind[idx(x, y)] = L.kind === 'marsh' ? WK.MARSH : WK.LAKE;
      }
    }
  }

  // ---------- 3. rivers (meandering, 4-connected)
  const plot4 = (x0, y0, x1, y1, fn) => {
    let x = x0, y = y0;
    fn(x, y);
    while (x !== x1 || y !== y1) {
      const dx = x1 - x, dy = y1 - y;
      if (Math.abs(dx) > Math.abs(dy)) x += Math.sign(dx); else y += Math.sign(dy);
      fn(x, y);
    }
  };
  for (const R of RIVERS) {
    const pts = R.pts.map(toXY);
    const rs = strHash(R.name);
    let prev = null;
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s], [bx, by] = pts[s + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      const steps = Math.ceil(len * 1.5);
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const m = (fbm((s * 50 + k) * 0.12 / SCALE, 0.5, rs, 3) - 0.5) * 7 * SCALE * Math.sin(Math.PI * t);
        const px = Math.round(ax + (bx - ax) * t + nx * m), py = Math.round(ay + (by - ay) * t + ny * m);
        if (prev) plot4(prev[0], prev[1], px, py, (x, y) => {
          if (inb(x, y) && land[idx(x, y)] && !wkind[idx(x, y)]) wkind[idx(x, y)] = WK.RIVER;
        });
        prev = [px, py];
      }
    }
  }

  // ---------- 4. distances: land->sea and sea->land (BFS, 4-neighbour)
  const bfs = (isSource, passable) => {
    const dist = new Int16Array(N).fill(-1);
    const q = new Int32Array(N);
    let qh = 0, qt = 0;
    for (let i = 0; i < N; i++) if (isSource(i)) { dist[i] = 0; q[qt++] = i; }
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (!inb(nx, ny)) continue;
        const j = idx(nx, ny);
        if (dist[j] >= 0 || !passable(j)) continue;
        dist[j] = dist[i] + 1;
        q[qt++] = j;
      }
    }
    return dist;
  };
  const distSea = bfs((i) => !land[i], (i) => land[i]);
  const distLand = bfs((i) => land[i], (i) => !land[i]);

  // ---------- 5. elevation
  const mts = MOUNTAINS.map((m) => ({ x: lonToX(m.lon), y: latToY(m.lat), r: kmToTiles(m.r), h: m.h }));
  const lows = LOWLANDS.map((l) => ({ ax: lonToX(l.a[0]), ay: latToY(l.a[1]), bx: lonToX(l.b[0]), by: latToY(l.b[1]), w: kmToTiles(l.w) / 2, d: l.d }));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (!land[i]) continue;
      let e = (fbm(x * 0.035, y * 0.035, SEED + 3, 5) - 0.45) * 0.45;
      let mf = 0;
      for (const m of mts) {
        const d2 = ((x - m.x) ** 2 + (y - m.y) ** 2) / (m.r * m.r);
        if (d2 < 6) { const g = Math.exp(-d2 * 1.5); e += m.h * g; mf = Math.max(mf, g); }
      }
      const ridge = 1 - Math.abs(fbm(x * 0.06, y * 0.06, SEED + 8, 3) * 2 - 1);
      e += (ridge - 0.5) * 0.25 * mf;
      for (const l of lows) {
        const vx = l.bx - l.ax, vy = l.by - l.ay;
        const t = Math.max(0, Math.min(1, ((x - l.ax) * vx + (y - l.ay) * vy) / (vx * vx + vy * vy)));
        const d = Math.hypot(x - (l.ax + vx * t), y - (l.ay + vy * t));
        e -= l.d * Math.exp(-((d / l.w) ** 2));
      }
      const cf = Math.min(1, distSea[i] / (5 * SCALE));
      e *= 0.35 + 0.65 * cf;
      elev[i] = Math.max(0, Math.min(1, e));
    }
  }

  // ---------- 6. base tiles
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (!land[i]) { tiles[i] = distLand[i] <= 2 && distLand[i] >= 0 ? T.SHALLOW : T.DEEP; continue; }
      if (wkind[i] === WK.LAKE) { tiles[i] = T.LAKE; continue; }
      if (wkind[i] === WK.MARSH) { tiles[i] = T.MARSH; continue; }
      if (wkind[i] === WK.RIVER) { tiles[i] = T.RIVER; continue; }
      const e = elev[i], ds = distSea[i];
      const rockyCoast = fbm(x * 0.08, y * 0.08, SEED + 5, 3) > 0.57 || e > 0.42;
      const f = fbm(x * 0.06, y * 0.06, SEED + 4, 4);
      const g2 = fbm(x * 0.2, y * 0.2, SEED + 6, 2);
      const rn = fbm(x * 0.15, y * 0.15, SEED + 12, 2);
      let t;
      if (ds <= 1 && !rockyCoast) t = T.SAND;
      else if (ds <= 2 && !rockyCoast && g2 > 0.5) t = T.SAND;
      else if (ds <= 1) t = T.ROCK;
      else if (e >= 0.66 && rn > 0.55) t = T.CLIFF;
      else if (e >= 0.56 + (rn - 0.5) * 0.2) t = f > 0.6 ? T.FOREST : T.ROCK;
      else if (e >= 0.22) t = f > 0.55 ? T.FOREST : T.HILL;
      else if (f > 0.62) t = T.FOREST;
      else if (g2 > 0.66) t = T.TALLGRASS;
      else if (g2 < 0.28) t = T.FLOWERS;
      else t = T.GRASS;
      tiles[i] = t;
    }
  }

  // ---------- 7. sub-regions (nearest center with a little noise)
  const regs = REGIONS.map((r) => ({ x: lonToX(r.lon), y: latToY(r.lat) }));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (!land[i]) { region[i] = 255; continue; }
      const rf = 0.05 / SCALE, jx = (fbm(x * rf, y * rf, SEED + 21, 2) - 0.5) * 18 * SCALE, jy = (fbm(x * rf, y * rf, SEED + 22, 2) - 0.5) * 18 * SCALE;
      let best = 0, bd = Infinity;
      for (let r = 0; r < regs.length; r++) {
        const d = (x + jx - regs[r].x) ** 2 + (y + jy - regs[r].y) ** 2;
        if (d < bd) { bd = d; best = r; }
      }
      region[i] = best;
    }
  }

  const isWaterTile = (t) => TILE_INFO[t].water;
  const addStructure = (s) => {
    const id = structures.length;
    s.id = id;
    structures.push(s);
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (inb(x, y)) structAt[idx(x, y)] = id;
    return s;
  };

  // spiral search helper
  const spiral = (cx, cy, maxR, ok) => {
    for (let r = 0; r <= maxR; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (ok(cx + dx, cy + dy)) return [cx + dx, cy + dy];
        }
      }
    }
    return null;
  };

  // ---------- 8. towns
  const cities = CITIES.map((c) => ({ ...c }));
  const villages = VILLAGES.map((v) => ({ ...v, village: true }));
  const npcs = [];
  const homes = [];
  // towns and villages share the builder; villages are smaller, have 1-2 shops and a sign instead of the fountain
  const buildSettlement = (c) => {
    const isVillage = !!c.village;
    // v0.5: bigger island -> slightly bigger towns; villages grew to host the emporio, the mestieri and the houses
    c.size = isVillage ? c.size + 2 : Math.round(c.size * 1.25);
    const r = c.size;
    const want = [Math.round(lonToX(c.lon)), Math.round(latToY(c.lat))];
    const okCenter = (x, y) => inb(x, y) && land[idx(x, y)] && distSea[idx(x, y)] >= 3 && !wkind[idx(x, y)];
    const [cx, cy] = spiral(want[0], want[1], 10, okCenter) || want;
    c.x = cx; c.y = cy;
    const rng = mulberry32(strHash(c.id));
    const inDisk = (x, y, rr) => (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr;
    for (let y = cy - r - 1; y <= cy + r + 1; y++) {
      for (let x = cx - r - 1; x <= cx + r + 1; x++) {
        if (!inb(x, y) || !inDisk(x, y, r + 1.5)) continue;
        const i = idx(x, y);
        reserved[i] = 1;
        if (!land[i] || isWaterTile(tiles[i])) continue;
        tiles[i] = inDisk(x, y, r) ? T.GRASS : (tiles[i] === T.CLIFF ? T.ROCK : tiles[i]);
      }
    }
    const pave = (x, y) => {
      if (!inb(x, y)) return;
      const i = idx(x, y);
      if (!land[i] || tiles[i] === T.LAKE || tiles[i] === T.MARSH) return;
      tiles[i] = tiles[i] === T.RIVER ? T.BRIDGE : T.COBBLE;
    };
    for (let d = -r; d <= r; d++) { pave(cx + d, cy); pave(cx, cy + d); }
    const sq = isVillage ? 1 : 2;
    for (let dy = -sq; dy <= sq; dy++) for (let dx = -sq; dx <= sq; dx++) pave(cx + dx, cy + dy);
    if (!isVillage) addStructure({ kind: 'fountain', x: cx, y: cy, w: 1, h: 1, city: c.id });
    // food shops (and in villages emporio + casa dei mestieri) around the square: top-left of a 3x2 footprint;
    // the door is (x+1, y+2)
    const slots = isVillage ? [[cx + 1, cy - 3], [cx - 3, cy - 3], [cx + 1, cy + 2], [cx - 3, cy + 2], [cx - 6, cy - 2], [cx + 4, cy - 2]]
      : [[cx - 3, cy - 4], [cx + 1, cy - 4], [cx - 6, cy - 2], [cx + 4, cy - 2], [cx - 3, cy + 3], [cx + 1, cy + 3]];
    const nShops = isVillage ? 2 : r >= 9 ? 4 : 3;
    c.shops = [];
    const tryBuilding = (sx, sy, make) => {
      for (let yy = sy; yy < sy + 3; yy++) {
        for (let xx = sx; xx < sx + 3; xx++) {
          if (yy === sy + 2 && xx !== sx + 1) continue;
          if (!inb(xx, yy)) return false;
          const i = idx(xx, yy);
          if (!land[i] || isWaterTile(tiles[i]) || structAt[i] >= 0 || !inDisk(xx, yy, r + 1.5)) return false;
          if (yy < sy + 2 && tiles[i] === T.COBBLE) return false;
        }
      }
      // the paved line from the door to the main street must stay on land and avoid other buildings
      const dx = sx + 1, dy = sy + 2;
      if (tiles[idx(dx, dy)] !== T.COBBLE) {
        for (let x = Math.min(dx, cx); x <= Math.max(dx, cx); x++) {
          const i = idx(x, dy);
          if (!land[i] || tiles[i] === T.LAKE || tiles[i] === T.MARSH || structAt[i] >= 0) return false;
        }
      }
      for (let yy = sy; yy < sy + 2; yy++) for (let xx = sx; xx < sx + 3; xx++) tiles[idx(xx, yy)] = T.GRASS;
      addStructure({ ...make(), x: sx, y: sy, w: 3, h: 2, [isVillage ? 'village' : 'city']: c.id, style: Math.floor(rng() * 1000) });
      if (tiles[idx(dx, dy)] !== T.COBBLE) for (let x = Math.min(dx, cx); x <= Math.max(dx, cx); x++) pave(x, dy);
      return true;
    };
    const wanted = [];
    for (let k = 0; k < nShops; k++) wanted.push(() => { const type = SHOP_ORDER[c.shops.length]; c.shops.push(type); return { kind: 'shop', shop: type }; });
    if (isVillage) wanted.push(() => ({ kind: 'emporio' }), () => ({ kind: 'mestieri' }));
    let slot = 0;
    for (const make of wanted) {
      let ok = false;
      while (!ok && slot < slots.length) { const [sx, sy] = slots[slot++]; ok = tryBuilding(sx, sy, make); }
      for (let a = 0; a < 300 && !ok; a++) ok = tryBuilding(cx - r + Math.floor(rng() * (2 * r - 2)), cy - r + Math.floor(rng() * (2 * r - 2)), make);
      if (!ok) log.push(`${c.id}: no room for a building`);
    }
    if (!c.shops.includes('forru')) log.push((isVillage ? 'village' : 'town') + ' without bakery: ' + c.id);
    // houses
    const target = Math.round(r * 2.2);
    let placed = 0;
    for (let a = 0; a < 400 && placed < target; a++) {
      const w = rng() < 0.3 ? 3 : 2, h = 2;
      const spread = isVillage ? 3 : 0; // villages are small: let houses sit on the outskirts too
      const x = cx - r + 1 - spread + Math.floor(rng() * (2 * r - w + 2 * spread));
      const y = cy - r + 1 - spread + Math.floor(rng() * (2 * r - h - 1 + 2 * spread));
      let ok = true;
      for (let yy = y - 1; yy <= y + h && ok; yy++) {
        for (let xx = x - 1; xx <= x + w && ok; xx++) {
          if (!inb(xx, yy)) { ok = false; break; }
          const i = idx(xx, yy);
          if (structAt[i] >= 0) ok = false;
          if (yy >= y && yy < y + h && xx >= x && xx < x + w) {
            const okTile = tiles[i] === T.GRASS || (isVillage && land[i] && HOUSE_GROUND.has(tiles[i]));
            if (!okTile || !inDisk(xx + 0.5, yy + 0.5, isVillage ? r + 2.2 : r - 0.3)) ok = false;
          } else if (isWaterTile(tiles[i])) ok = false;
        }
      }
      if (!ok) continue;
      const doorX = x + (w >> 1), doorY = y + h;
      if (tiles[idx(doorX, doorY)] !== T.GRASS && tiles[idx(doorX, doorY)] !== T.COBBLE && !(isVillage && HOUSE_GROUND.has(tiles[idx(doorX, doorY)]))) continue;
      if (isVillage) for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) tiles[idx(xx, yy)] = T.GRASS;
      const hs = addStructure({ kind: 'house', x, y, w, h, style: Math.floor(rng() * 1000), [isVillage ? 'village' : 'city']: c.id });
      tiles[idx(doorX, doorY)] = T.COBBLE;
      reserved[idx(doorX, doorY)] = 1;
      if (inb(doorX, doorY + 1)) reserved[idx(doorX, doorY + 1)] = 1;
      // in villages the first houses are habitable: one may become the player's home, the others are for sale
      if (isVillage && placed < 3) { hs.home = `${c.id}:${placed}`; homes.push(hs); }
      placed++;
    }
    const missions = MISSIONS.filter((q) => (isVillage ? q.giver.village : q.giver.town) === c.id).map((q) => q.id);
    const freeSpot = (x, y) => inb(x, y) && structAt[idx(x, y)] < 0 && land[idx(x, y)] && !isWaterTile(tiles[idx(x, y)])
      && structAt[idx(x, y - 1)] < 0 && !npcs.some((n) => n.x === x && n.y === y) && !(x === cx && y === cy + 1);
    if (isVillage) {
      // the village sign, readable from the tile below it
      const sp = [[cx + 1, cy + 1], [cx - 1, cy + 1], [cx + 2, cy + 1], [cx - 2, cy + 1], [cx + 1, cy - 1], [cx - 1, cy - 1]]
        .find(([x, y]) => freeSpot(x, y) && freeSpot(x, y + 1)) || [cx, cy - 1];
      addStructure({ kind: 'sign', x: sp[0], y: sp[1], w: 1, h: 1, village: c.id });
      tiles[idx(sp[0], sp[1] + 1)] = T.COBBLE;
    }
    const np = isVillage ? (spiral(cx - 1, cy + 1, 4, (x, y) => freeSpot(x, y) && structAt[idx(x, y + 1)] < 0) || [cx - 1, cy + 1]) : [cx + 2, cy + 1];
    const npc = { x: np[0], y: np[1], dir: 'down', [isVillage ? 'village' : 'city']: c.id, name: 'Abitante di ' + c.name, lines: c.npc, missions, seed: strHash(c.id + 'npc') };
    npcs.push(npc);
    c.spawn = { x: cx, y: cy + 1 };
  };
  for (const c of cities) buildSettlement(c);
  for (const v of villages) buildSettlement(v);

  // ---------- 9. sites
  const sites = SITES.map((s) => ({ ...s }));
  for (const s of sites) {
    const [fw, fh] = LANDMARK_FOOT[s.kind];
    const want = [Math.round(lonToX(s.lon)), Math.round(latToY(s.lat))];
    const okAt = (cx, cy) => {
      const x0 = cx - (fw >> 1), y0 = cy - fh + 1;
      for (let y = y0 - 2; y <= y0 + fh + 2; y++) {
        for (let x = x0 - 2; x <= x0 + fw + 1; x++) {
          if (!inb(x, y)) return false;
          const i = idx(x, y);
          if (!land[i] || wkind[i] || structAt[i] >= 0) return false;
          if (s.kind !== 'spiaggia' && distSea[i] < 2 && y <= y0 + fh) return false;
        }
      }
      return true;
    };
    const pos = spiral(want[0], want[1], 14, okAt);
    if (!pos) log.push('site forced: ' + s.id);
    const [cx, cy] = pos || want;
    const x0 = cx - (fw >> 1), y0 = cy - fh + 1;
    for (let y = y0 - 2; y <= y0 + fh + 2; y++) {
      for (let x = x0 - 2; x <= x0 + fw + 1; x++) {
        if (!inb(x, y)) continue;
        const i = idx(x, y);
        reserved[i] = 1;
        if (!pos) { land[i] = 1; wkind[i] = 0; }
        if (s.kind === 'spiaggia') { tiles[i] = T.SAND; continue; }
        if (s.kind === 'gola' || s.kind === 'vetta' || s.kind === 'grotta') tiles[i] = T.ROCK;
        else if (tiles[i] !== T.SAND) tiles[i] = T.GRASS;
      }
    }
    const st = addStructure({ kind: s.kind, x: x0, y: y0, w: fw, h: fh, site: s.id });
    s.x = x0 + fw / 2; s.y = y0 + fh / 2;
    s.struct = st.id;
    s.entrance = { x: x0 + (fw >> 1), y: y0 + fh };
  }

  // ---------- 10. routes (A* over a terrain cost field, carved as dirt roads)
  const nodes = {};
  for (const c of [...cities, ...villages]) nodes[c.id] = { x: c.x, y: c.y + 1 };
  for (const s of sites) nodes[s.id] = s.entrance;

  const baseCost = (i, allowWater) => {
    if (structAt[i] >= 0) return Infinity;
    switch (tiles[i]) {
      case T.DEEP: case T.SHALLOW: case T.LAKE: case T.MARSH: return allowWater ? 30 : Infinity;
      case T.RIVER: return 7;
      case T.PATH: case T.BRIDGE: return 0.45;
      case T.COBBLE: return 0.4;
      case T.SAND: return 1.6;
      case T.HILL: return 1.3;
      case T.FOREST: return 1.6;
      case T.ROCK: return 2.2;
      case T.CLIFF: return 6;
      default: return 1;
    }
  };

  // low-frequency "difficulty" field so roads wind around instead of running straight
  const windy = new Float32Array(N);
  const wf = 0.09 / SCALE;
  for (let i = 0; i < N; i++) windy[i] = Math.max(0, fbm((i % W) * wf, ((i / W) | 0) * wf, SEED + 13, 3) - 0.4) * 5;
  const gScore = new Float32Array(N);
  const came = new Int32Array(N);
  const closed = new Uint8Array(N);
  const heapI = new Int32Array(N * 2), heapF = new Float32Array(N * 2);

  function astar(s, t, allowWater) {
    gScore.fill(Infinity); closed.fill(0);
    let hn = 0;
    const push = (i, f) => {
      let k = hn++;
      while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapI[k] = heapI[p]; heapF[k] = heapF[p]; k = p; }
      heapI[k] = i; heapF[k] = f;
    };
    const pop = () => {
      const top = heapI[0];
      const li = heapI[--hn], lf = heapF[hn];
      let k = 0;
      while (true) {
        let c = 2 * k + 1;
        if (c >= hn) break;
        if (c + 1 < hn && heapF[c + 1] < heapF[c]) c++;
        if (heapF[c] >= lf) break;
        heapI[k] = heapI[c]; heapF[k] = heapF[c]; k = c;
      }
      heapI[k] = li; heapF[k] = lf;
      return top;
    };
    const tx = t % W, ty = (t / W) | 0;
    gScore[s] = 0; came[s] = -1;
    push(s, 0);
    while (hn > 0) {
      const i = pop();
      if (i === t) break;
      if (closed[i]) continue;
      closed[i] = 1;
      const x = i % W, y = (i / W) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (!inb(nx, ny)) continue;
        const j = idx(nx, ny);
        if (closed[j]) continue;
        let c = j === t ? 1 : baseCost(j, allowWater);
        if (c === Infinity) continue;
        c += hash2(nx, ny, SEED + 9) * 0.4 + windy[j] + Math.abs(elev[j] - elev[i]) * 25 * SCALE;
        const g = gScore[i] + c;
        if (g < gScore[j]) {
          gScore[j] = g; came[j] = i;
          push(j, g + (Math.abs(nx - tx) + Math.abs(ny - ty)) * 0.75);
        }
      }
    }
    if (gScore[t] === Infinity) return null;
    const path = [];
    for (let i = t; i !== -1; i = came[i]) path.push(i);
    return path.reverse();
  }

  const carve = (i, wide, prev) => {
    if (structAt[i] >= 0) return;
    const t = tiles[i];
    if (t === T.RIVER || TILE_INFO[t].water) tiles[i] = T.BRIDGE;
    else if (t !== T.COBBLE && t !== T.BRIDGE) tiles[i] = T.PATH;
    obj[i] = 0; reserved[i] = 1;
    if (wide && prev >= 0) {
      const horiz = Math.abs(i - prev) === 1;
      const j = horiz ? i + W : i + 1;
      if (j < N && structAt[j] < 0) {
        const tj = tiles[j];
        if (!TILE_INFO[tj].water && tj !== T.COBBLE && tj !== T.BRIDGE) { tiles[j] = T.PATH; obj[j] = 0; reserved[j] = 1; }
        else if (tiles[i] === T.BRIDGE && TILE_INFO[tj].water) { tiles[j] = T.BRIDGE; reserved[j] = 1; }
      }
    }
  };

  const routes = [];
  for (const [a, b, main] of ROUTES) {
    const A = nodes[a], B = nodes[b];
    if (!A || !B) { log.push('route missing node ' + a + '-' + b); continue; }
    const s = idx(A.x, A.y), t = idx(B.x, B.y);
    let path = astar(s, t, false);
    if (!path) { path = astar(s, t, true); log.push('route via water ' + a + '-' + b); }
    if (!path) { log.push('route FAILED ' + a + '-' + b); continue; }
    for (let k = 0; k < path.length; k++) carve(path[k], !!main, k > 0 ? path[k - 1] : -1);
    routes.push({ a, b, main: !!main, len: path.length });
  }

  // ---------- 11. scatter vegetation & rocks
  const galluraY = latToY(40.72), galluraX = lonToX(8.95);
  const settlements = [...cities, ...villages];
  // prickly pears grow as hedges around the inhabited places
  const ficoZone = new Uint8Array(N);
  for (const c of settlements) {
    const R = c.size + 6;
    for (let y = c.y - R; y <= c.y + R; y++) for (let x = c.x - R; x <= c.x + R; x++) {
      const d2 = (x - c.x) ** 2 + (y - c.y) ** 2;
      if (inb(x, y) && d2 <= R * R && d2 > (c.size + 2) ** 2) ficoZone[idx(x, y)] = 1;
    }
  }
  const of = 0.05 / SCALE;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (reserved[i] || structAt[i] >= 0) continue;
      const t = tiles[i];
      const r = hash2(x, y, SEED + 11);
      const gallura = y < galluraY && x > galluraX;
      const coastal = distSea[i] >= 0 && distSea[i] <= 4 * SCALE;
      const tree = gallura ? O.CORK : coastal ? O.PINE : O.OAK;
      // olive groves on the low hills
      const grove = elev[i] < 0.38 && fbm(x * of, y * of, SEED + 31, 2) > 0.6;
      let o = 0;
      switch (t) {
        case T.FOREST: o = r < 0.55 ? tree : r < 0.63 ? O.BUSH : 0; break;
        case T.GRASS: case T.TALLGRASS: case T.FLOWERS:
          o = ficoZone[i] && r < 0.05 ? O.FICO : grove && r < 0.09 ? O.OLIVE : r < 0.025 ? tree : r < 0.06 ? O.BUSH : 0; break;
        case T.HILL: o = grove && r < 0.1 ? O.OLIVE : r < 0.07 ? tree : r < 0.15 ? O.BUSH : (gallura && r < 0.2) ? O.BOULDER : 0; break;
        case T.ROCK: o = r < 0.09 ? O.BOULDER : r < 0.12 ? O.BUSH : 0; break;
        case T.SAND: o = distSea[i] >= 2 && r < 0.05 ? O.PINE : r < 0.065 ? O.PALM : 0; break;
        case T.MARSH: o = r < 0.025 ? O.FLAMINGO : 0; break;
        default: o = 0;
      }
      obj[i] = o;
    }
  }

  // ---------- 11b. mission givers next to sites
  const siteGivers = new Map();
  for (const m of MISSIONS) {
    if (!m.giver.site) continue;
    const key = giverKey(m);
    if (siteGivers.has(key)) { siteGivers.get(key).missions.push(m.id); continue; }
    const s = sites.find((q) => q.id === m.giver.site);
    const e = s.entrance;
    const free = (x, y) => {
      if (!inb(x, y)) return false;
      const i = idx(x, y), t = tiles[i];
      return !TILE_INFO[t].solid && !obj[i] && structAt[i] < 0 && t !== T.PATH && t !== T.BRIDGE
        && !(x === e.x && (y === e.y || y === e.y + 1)) && !npcs.some((n) => n.x === x && n.y === y);
    };
    const p = spiral(e.x + 2, e.y, 6, free) || [e.x + 2, e.y];
    const npc = { x: p[0], y: p[1], dir: 'down', name: m.giver.name, lines: ['Grazie ancora, viaggiatore. Buon cammino!'], missions: [m.id], seed: strHash(m.id) };
    siteGivers.set(key, npc);
    npcs.push(npc);
  }

  // ---------- 11c. ambient people and animals: some people can talk, most just live their lives
  const animals = [];
  const rngA = mulberry32(SEED + 4242);
  const taken = new Set(npcs.map((n) => idx(n.x, n.y)));
  const keepFree = new Set();
  for (const st of structures) if (['shop', 'house', 'sign', 'emporio', 'mestieri'].includes(st.kind)) keepFree.add(idx(st.x + (st.w >> 1), st.y + st.h));
  for (const st of sites) { keepFree.add(idx(st.entrance.x, st.entrance.y)); keepFree.add(idx(st.entrance.x, st.entrance.y + 1)); }
  const spawnOk = (x, y) => {
    if (!inb(x, y)) return false;
    const i = idx(x, y), t = tiles[i];
    return !TILE_INFO[t].solid && !TILE_INFO[t].water && !obj[i] && structAt[i] < 0 && !taken.has(i) && !keepFree.has(i)
      && !(y > 0 && structAt[i - W] >= 0);
  };
  const nearSettlement = (x, y, pad) => settlements.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= (c.size + pad) ** 2);
  const PASTURE = new Set([T.GRASS, T.TALLGRASS, T.FLOWERS, T.HILL]);
  const DIRS = ['down', 'left', 'right', 'up'];
  const randTile = () => { const x = 2 + Math.floor(rngA() * (W - 4)), y = 2 + Math.floor(rngA() * (H - 4)); return [x, y, idx(x, y)]; };
  const addPerson = (x, y, role, wander, pTalk, extra = {}) => {
    taken.add(idx(x, y));
    const p = { x, y, dir: DIRS[Math.floor(rngA() * 4)], home: { x, y }, wander, role, ambient: true, talk: rngA() < pTalk, seed: Math.floor(rngA() * 1e9), ...extra };
    npcs.push(p);
    return p;
  };
  const addAnimal = (x, y, kind, wander, extra = {}) => {
    taken.add(idx(x, y));
    const a = { x, y, dir: rngA() < 0.5 ? 'left' : 'right', home: { x, y }, wander, kind, seed: Math.floor(rngA() * 1e9), ...extra };
    animals.push(a);
    return a;
  };
  // a group of animals around (x, y)
  const herd = (x, y, kind, n, spread, wander, okTile, extra) => {
    let placed = 0;
    for (let tries = 0; placed < n && tries < n * 12; tries++) {
      const sx = x + Math.round((rngA() - 0.5) * spread), sy = y + Math.round((rngA() - 0.5) * spread);
      if (!spawnOk(sx, sy) || !okTile(tiles[idx(sx, sy)])) continue;
      const a = addAnimal(sx, sy, kind, wander, extra);
      a.home = { x, y };
      placed++;
    }
    return placed;
  };
  // townsfolk
  for (const c of settlements) {
    const n = c.village ? 3 : 4 + Math.floor(c.size / 2);
    for (let k = 0, tries = 0; k < n && tries < 80; tries++) {
      const a = rngA() * Math.PI * 2, d = rngA() * (c.size - 1);
      const x = Math.round(c.x + Math.cos(a) * d), y = Math.round(c.y + Math.sin(a) * d);
      if (!spawnOk(x, y)) continue;
      addPerson(x, y, 'paesano', rngA() < 0.75 ? c.size - 1 : 0, 0.4, { [c.village ? 'village' : 'city']: c.id });
      k++;
    }
    // hens in the courtyards, and a donkey in some villages
    herd(c.x, c.y, 'gallina', c.village ? 3 : 2, c.size * 1.6, 3, () => true, { place: c.id });
    if (c.village && rngA() < 0.6) herd(c.x, c.y, 'asino', 1, c.size * 2 + 4, 3, (t) => PASTURE.has(t), { place: c.id });
  }
  // travellers along the roads
  const roadTiles = [];
  for (let i = 0; i < N; i++) if (tiles[i] === T.PATH) roadTiles.push(i);
  const travellers = [];
  for (let k = 0; k < 8000 && travellers.length < 90; k++) {
    const i = roadTiles[Math.floor(rngA() * roadTiles.length)];
    const x = i % W, y = (i / W) | 0;
    if (!spawnOk(x, y) || nearSettlement(x, y, 4) || travellers.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 24)) continue;
    travellers.push(addPerson(x, y, 'viandante', 10, 0.5, { onPath: true }));
  }
  // shepherds with their flocks
  const shepherds = [];
  for (let k = 0; k < 20000 && shepherds.length < 60; k++) {
    const [x, y, i] = randTile();
    if (!PASTURE.has(tiles[i]) || distSea[i] < 6 || !spawnOk(x, y) || nearSettlement(x, y, 12)) continue;
    if (shepherds.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 28)) continue;
    shepherds.push(addPerson(x, y, 'pastore', 3, 0.6));
    herd(x, y, 'pecora', 3 + Math.floor(rngA() * 4), 8, 5, (t) => PASTURE.has(t));
  }
  // goats on the rocky hills
  const goatHerds = [];
  for (let k = 0; k < 20000 && goatHerds.length < 34; k++) {
    const [x, y, i] = randTile();
    if ((tiles[i] !== T.ROCK && tiles[i] !== T.HILL) || elev[i] < 0.35 || !spawnOk(x, y) || nearSettlement(x, y, 8)) continue;
    if (goatHerds.some((q) => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 26)) continue;
    if (herd(x, y, 'capra', 3 + Math.floor(rngA() * 3), 7, 5, (t) => t === T.ROCK || t === T.HILL || t === T.GRASS)) goatHerds.push([x, y]);
  }
  // wild animals: they wander farther and keep away from people (shy)
  const wild = (kind, count, okAt, wander, group = 1) => {
    for (let k = 0, made = 0; k < 40000 && made < count; k++) {
      const [x, y, i] = randTile();
      if (!spawnOk(x, y) || nearSettlement(x, y, 6) || !okAt(x, y, i)) continue;
      made += herd(x, y, kind, group, 5, wander, (t) => !TILE_INFO[t].water, { wild: true });
    }
  };
  const near = (lon, lat, km) => { const X = lonToX(lon), Y = latToY(lat), R = kmToTiles(km); return (x, y) => (x - X) ** 2 + (y - Y) ** 2 <= R * R; };
  wild('lepre', 130, (x, y, i) => PASTURE.has(tiles[i]), 7);
  wild('pernice', 80, (x, y, i) => tiles[i] === T.TALLGRASS || tiles[i] === T.HILL || tiles[i] === T.FLOWERS, 5, 2);
  wild('cinghiale', 60, (x, y, i) => tiles[i] === T.FOREST, 6);
  wild('muflone', 44, (x, y, i) => (tiles[i] === T.ROCK || tiles[i] === T.HILL) && elev[i] > 0.45, 7, 2);
  const arcosu = near(8.83, 39.17, 14), setteFratelli = near(9.42, 39.30, 14);
  wild('cervo', 30, (x, y, i) => (arcosu(x, y) || setteFratelli(x, y)) && (tiles[i] === T.FOREST || tiles[i] === T.HILL || tiles[i] === T.GRASS), 7, 2);
  const giara = near(8.96, 39.755, 5);
  wild('cavallino', 20, (x, y, i) => giara(x, y) && PASTURE.has(tiles[i]), 6, 3);
  // fishermen on the beaches, facing the sea
  const fishers = [];
  const seaDir = (x, y) => [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]
    .find(([, dx, dy]) => inb(x + dx, y + dy) && (tiles[idx(x + dx, y + dy)] === T.SHALLOW || tiles[idx(x + dx, y + dy)] === T.DEEP));
  for (let k = 0; k < 40000 && fishers.length < 30; k++) {
    const x = 1 + Math.floor(rngA() * (W - 2)), y = 1 + Math.floor(rngA() * (H - 2));
    if (tiles[idx(x, y)] !== T.SAND || !spawnOk(x, y)) continue;
    const sd = seaDir(x, y);
    if (!sd || fishers.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 30)) continue;
    const p = addPerson(x, y, 'pescatore', 0, 0.5);
    p.dir = sd[0];
    fishers.push(p);
  }
  // visitors at the sites
  for (const st of sites) {
    if (rngA() > 0.5) continue;
    const e = st.entrance;
    const p = spiral(e.x - 2, e.y + 1, 4, (x, y) => spawnOk(x, y) && tiles[idx(x, y)] !== T.PATH);
    if (p) addPerson(p[0], p[1], 'pellegrino', 2, 0.5);
  }

  // ---------- 12. collision + water foam mask
  const solid = new Uint8Array(N);
  const foam = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      solid[i] = TILE_INFO[tiles[i]].solid || OBJ_INFO[obj[i]].solid || structAt[i] >= 0 ? 1 : 0;
      if (TILE_INFO[tiles[i]].water) {
        let m = 0;
        const dry = (xx, yy) => inb(xx, yy) && !TILE_INFO[tiles[idx(xx, yy)]].water;
        if (dry(x, y - 1)) m |= 1;
        if (dry(x + 1, y)) m |= 2;
        if (dry(x, y + 1)) m |= 4;
        if (dry(x - 1, y)) m |= 8;
        foam[i] = m;
      }
    }
  }
  // every door of a village must be reachable on foot from the square (people and animals move, so they don't count)
  for (const v of villages) {
    const R = v.size + 8, seen = new Set([idx(v.x, v.y + 1)]), q = [[v.x, v.y + 1]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = idx(nx, ny);
        if (!inb(nx, ny) || seen.has(j) || solid[j] || Math.abs(nx - v.x) > R || Math.abs(ny - v.y) > R) continue;
        seen.add(j); q.push([nx, ny]);
      }
    }
    for (const st of structures) {
      if (st.village !== v.id || st.kind === 'sign') continue;
      if (seen.has(idx(st.x + (st.w >> 1), st.y + st.h))) continue;
      if (st.home) { homes.splice(homes.indexOf(st), 1); delete st.home; }
      log.push(`${v.id}: unreachable ${st.kind}`);
    }
  }
  for (const n of npcs) solid[idx(n.x, n.y)] = 1;
  for (const a of animals) solid[idx(a.x, a.y)] = 1;

  const world = {
    W, H, tiles, obj, elev, region, solid, structAt, structures, cities, villages, sites, npcs, animals, homes, routes, foam, distSea,
    regionNames: REGIONS.map((r) => r.name), log, genMs: 0,
    idx, inb,
    isSolid(x, y) { return !inb(x, y) || solid[idx(x, y)] === 1; },
    tileAt(x, y) { return inb(x, y) ? tiles[idx(x, y)] : T.DEEP; },
    regionAt(x, y) { if (!inb(x, y)) return null; const r = region[idx(x, y)]; return r === 255 ? null : REGIONS[r].name; },
    cityAt(x, y) { return cities.find((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= (c.size + 1) ** 2) || null; },
    villageAt(x, y) { return villages.find((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= (c.size + 1) ** 2) || null; },
    // any inhabited place with food (town or village)
    placeAt(x, y) { return this.cityAt(x, y) || this.villageAt(x, y); },
    village(id) { return villages.find((v) => v.id === id); },
    site(id) { return sites.find((s) => s.id === id); },
    city(id) { return cities.find((c) => c.id === id); },
    home(key) { return homes.find((h) => h.home === key); },
  };
  world.genMs = Date.now() - t0;
  return world;
}
