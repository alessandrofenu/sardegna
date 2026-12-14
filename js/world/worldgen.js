// Deterministic world generation from real geography. DOM-free: runs in the browser and in Node.
import { COLS, ROWS, SEED, lonToX, latToY, kmToTiles } from '../config.js';
import { fbm, hash2, mulberry32 } from '../util/rng.js';
import { COAST, ISLANDS, MOUNTAINS, LOWLANDS, LAKES, RIVERS, REGIONS } from '../data/geography.js';
import { CITIES, SITES, ROUTES } from '../data/places.js';
import { T, TILE_INFO, O, OBJ_INFO, LANDMARK_FOOT } from './tiles.js';
import { SHOP_ORDER } from '../data/foods.js';
import { MISSIONS, giverKey } from '../data/missions.js';

const WK = { NONE: 0, LAKE: 1, MARSH: 2, RIVER: 3 };

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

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

  // ---------- 1. land mask from the coastline, with a noisy jitter for natural coasts
  const toXY = (p) => [lonToX(p[0]), latToY(p[1])];
  const polys = [COAST.map(toXY), ...ISLANDS.map((i) => i.poly.map(toXY))].map((pts) => {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { pts, x0: Math.min(...xs) - 3, x1: Math.max(...xs) + 3, y0: Math.min(...ys) - 3, y1: Math.max(...ys) + 3 };
  });
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const jx = (fbm(x * 0.13, y * 0.13, SEED + 1, 3) - 0.5) * 3.2;
      const jy = (fbm(x * 0.13, y * 0.13, SEED + 2, 3) - 0.5) * 3.2;
      const px = x + 0.5 + jx, py = y + 0.5 + jy;
      for (const p of polys) {
        if (px < p.x0 || px > p.x1 || py < p.y0 || py > p.y1) continue;
        if (pointInPoly(px, py, p.pts)) { land[idx(x, y)] = 1; break; }
      }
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
        const m = (fbm((s * 50 + k) * 0.12, 0.5, rs, 3) - 0.5) * 7 * Math.sin(Math.PI * t);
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
      const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      for (const [nx, ny] of nb) {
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
      const cf = Math.min(1, distSea[i] / 5);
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
      const jx = (fbm(x * 0.05, y * 0.05, SEED + 21, 2) - 0.5) * 18, jy = (fbm(x * 0.05, y * 0.05, SEED + 22, 2) - 0.5) * 18;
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
  const npcs = [];
  for (const c of cities) {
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
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pave(cx + dx, cy + dy);
    addStructure({ kind: 'fountain', x: cx, y: cy, w: 1, h: 1, city: c.id });
    // food shops around the square: top-left of a 3x2 footprint; the door is (x+1, y+2)
    const slots = [[cx - 3, cy - 4], [cx + 1, cy - 4], [cx - 6, cy - 2], [cx + 4, cy - 2], [cx - 3, cy + 3], [cx + 1, cy + 3]];
    const nShops = r >= 7 ? 4 : 3;
    c.shops = [];
    const tryShop = (sx, sy) => {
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
      const type = SHOP_ORDER[c.shops.length];
      addStructure({ kind: 'shop', shop: type, x: sx, y: sy, w: 3, h: 2, city: c.id, style: Math.floor(rng() * 1000) });
      if (tiles[idx(dx, dy)] !== T.COBBLE) for (let x = Math.min(dx, cx); x <= Math.max(dx, cx); x++) pave(x, dy);
      c.shops.push(type);
      return true;
    };
    for (const [sx, sy] of slots) { if (c.shops.length >= nShops) break; tryShop(sx, sy); }
    for (let a = 0; a < 300 && c.shops.length < nShops; a++) {
      tryShop(cx - r + Math.floor(rng() * (2 * r - 2)), cy - r + Math.floor(rng() * (2 * r - 2)));
    }
    if (!c.shops.includes('forru')) log.push('town without bakery: ' + c.id);
    // houses
    const target = Math.round(r * 2.2);
    let placed = 0;
    for (let a = 0; a < 400 && placed < target; a++) {
      const w = rng() < 0.3 ? 3 : 2, h = 2;
      const x = cx - r + 1 + Math.floor(rng() * (2 * r - w));
      const y = cy - r + 1 + Math.floor(rng() * (2 * r - h - 1));
      let ok = true;
      for (let yy = y - 1; yy <= y + h && ok; yy++) {
        for (let xx = x - 1; xx <= x + w && ok; xx++) {
          if (!inb(xx, yy)) { ok = false; break; }
          const i = idx(xx, yy);
          if (structAt[i] >= 0) ok = false;
          if (yy >= y && yy < y + h && xx >= x && xx < x + w) {
            if (tiles[i] !== T.GRASS || !inDisk(xx + 0.5, yy + 0.5, r - 0.3)) ok = false;
          } else if (isWaterTile(tiles[i])) ok = false;
        }
      }
      if (!ok) continue;
      const doorX = x + (w >> 1), doorY = y + h;
      if (tiles[idx(doorX, doorY)] !== T.GRASS && tiles[idx(doorX, doorY)] !== T.COBBLE) continue;
      addStructure({ kind: 'house', x, y, w, h, style: Math.floor(rng() * 1000), city: c.id });
      tiles[idx(doorX, doorY)] = T.COBBLE;
      placed++;
    }
    const missions = MISSIONS.filter((q) => q.giver.town === c.id).map((q) => q.id);
    const npc = { x: cx + 2, y: cy + 1, dir: 'down', city: c.id, name: 'Abitante di ' + c.name, lines: c.npc, missions, seed: strHash(c.id + 'npc') };
    npcs.push(npc);
    c.spawn = { x: cx, y: cy + 1 };
  }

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
  for (const c of cities) nodes[c.id] = { x: c.x, y: c.y + 1 };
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
  for (let i = 0; i < N; i++) windy[i] = Math.max(0, fbm((i % W) * 0.09, ((i / W) | 0) * 0.09, SEED + 13, 3) - 0.4) * 5;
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
        c += hash2(nx, ny, SEED + 9) * 0.4 + windy[j] + Math.abs(elev[j] - elev[i]) * 25;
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
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (reserved[i] || structAt[i] >= 0) continue;
      const t = tiles[i];
      const r = hash2(x, y, SEED + 11);
      const gallura = y < galluraY && x > galluraX;
      const coastal = distSea[i] >= 0 && distSea[i] <= 4;
      const tree = gallura ? O.CORK : coastal ? O.PINE : O.OAK;
      let o = 0;
      switch (t) {
        case T.FOREST: o = r < 0.55 ? tree : r < 0.63 ? O.BUSH : 0; break;
        case T.GRASS: case T.TALLGRASS: case T.FLOWERS: o = r < 0.025 ? tree : r < 0.06 ? O.BUSH : 0; break;
        case T.HILL: o = r < 0.07 ? tree : r < 0.15 ? O.BUSH : (gallura && r < 0.2) ? O.BOULDER : 0; break;
        case T.ROCK: o = r < 0.08 ? O.BOULDER : r < 0.11 ? O.BUSH : 0; break;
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
  for (const n of npcs) solid[idx(n.x, n.y)] = 1;

  const world = {
    W, H, tiles, obj, elev, region, solid, structAt, structures, cities, sites, npcs, routes, foam, distSea,
    regionNames: REGIONS.map((r) => r.name), log, genMs: 0,
    idx, inb,
    isSolid(x, y) { return !inb(x, y) || solid[idx(x, y)] === 1; },
    tileAt(x, y) { return inb(x, y) ? tiles[idx(x, y)] : T.DEEP; },
    regionAt(x, y) { if (!inb(x, y)) return null; const r = region[idx(x, y)]; return r === 255 ? null : REGIONS[r].name; },
    cityAt(x, y) { return cities.find((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= (c.size + 1) ** 2) || null; },
    site(id) { return sites.find((s) => s.id === id); },
    city(id) { return cities.find((c) => c.id === id); },
  };
  world.genMs = Date.now() - t0;
  return world;
}
