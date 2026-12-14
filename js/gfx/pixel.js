// Small canvas helpers for procedural pixel art.

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// amt < 0 darkens, amt > 0 lightens (0..1)
export function shade(hex, amt) {
  let [r, g, b] = hexToRgb(hex);
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export function px(g, x, y, c) {
  g.fillStyle = c;
  g.fillRect(x, y, 1, 1);
}

export function rect(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

// Draw a string pixel-map. '.' = skip. palette maps chars to colors (null/undefined = skip).
export function drawMap(g, rows, pal, ox = 0, oy = 0, mirror = false, width = 16) {
  for (let y = 0; y < rows.length; y++) {
    const r = rows[y];
    if (!r) continue;
    for (let x = 0; x < r.length; x++) {
      const ch = r[x];
      if (ch === '.' || ch === ' ') continue;
      const c = pal[ch];
      if (!c) continue;
      g.fillStyle = c;
      g.fillRect(mirror ? ox + width - 1 - x : ox + x, oy + y, 1, 1);
    }
  }
}

export function speckle(g, rng, n, colors, x0 = 0, y0 = 0, w = 16, h = 16) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(rng() * colors.length)];
    g.fillRect(x0 + Math.floor(rng() * w), y0 + Math.floor(rng() * h), 1, 1);
  }
}

// Shaded blob made of ellipses, lit from the top-left, with a dark outline.
// circles: [{x, y, rx, ry}], pal: {outline, dark, mid, light, hi?}
export function blob(g, circles, pal, rng, opts = {}) {
  const { dither = 0.18, ox = 0, oy = 0, w = 64, h = 64 } = opts;
  const inside = (x, y) => {
    for (const c of circles) {
      const dx = (x + 0.5 - c.x) / c.rx, dy = (y + 0.5 - c.y) / (c.ry ?? c.rx);
      if (dx * dx + dy * dy <= 1) return c;
    }
    return null;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = inside(x, y);
      if (!c) continue;
      let col;
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) col = pal.outline;
      else {
        const nx = (x + 0.5 - c.x) / c.rx, ny = (y + 0.5 - c.y) / (c.ry ?? c.rx);
        const v = (-nx - ny) * 0.5 + (rng() - 0.5) * dither;
        col = v > 0.45 && pal.hi ? pal.hi : v > 0.18 ? pal.light : v < -0.28 ? pal.dark : pal.mid;
      }
      g.fillStyle = col;
      g.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

// Outline every opaque pixel that touches transparency (1px, outside).
export function outlineCanvas(c, color) {
  const g = c.getContext('2d');
  const { width: w, height: h } = c;
  const d = g.getImageData(0, 0, w, h).data;
  const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (a(x, y)) continue;
    if (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)) g.fillRect(x, y, 1, 1);
  }
}
