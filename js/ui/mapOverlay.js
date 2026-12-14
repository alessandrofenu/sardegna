// Full-island map (M). Shows towns (teleport hubs), sites (discovered or "?") and the player.
import { TILE_INFO, T } from '../world/tiles.js';
import { hexToRgb } from '../gfx/pixel.js';
import { icon } from '../gfx/icons.js';

const SCALE = 2; // base map pixels per tile

export class MapOverlay {
  constructor(root, world, game) {
    this.world = world;
    this.game = game;
    this.isOpen = false;
    this.sel = 0;
    this.hover = null;
    this.el = document.createElement('div');
    this.el.className = 'overlay map-overlay';
    this.el.innerHTML = `
      <div class="map-wrap">
        <div class="map-frame pixel-box"><canvas class="map-canvas"></canvas><div class="map-tip"></div></div>
        <div class="map-side pixel-box">
          <h2>Sardigna</h2>
          <p class="hungry-msg">Hai troppa fame per camminare! Scegli una città dove andare a mangiare.</p>
          <p class="muted">Viaggia verso una città o verso casa tua: clicca sulla mappa o scegli dalla lista. In città e nei paesi trovi panetterie e trattorie.</p>
          <div class="city-list"></div>
          <div class="legend">
            <div><span class="lg city"></span> Città (teletrasporto)</div>
            <div><span class="lg village"></span> Paese</div>
            <div><span class="lg home"></span> Casa tua (teletrasporto)</div>
            <div><span class="lg site"></span> Sito scoperto</div>
            <div><span class="lg unk">?</span> Sito misterioso</div>
            <div><span class="lg you"></span> Tu sei qui</div>
            <div><span class="lg give">!</span> Missione da accettare</div>
            <div><span class="lg turn">?</span> Missione da consegnare</div>
            <div><span class="lg target"></span> Obiettivo di missione</div>
          </div>
          <p class="muted small">Frecce: scegli · Invio: viaggia · M/Esc: chiudi</p>
          <button class="btn close-btn">Chiudi</button>
        </div>
      </div>`;
    root.appendChild(this.el);
    this.canvas = this.el.querySelector('.map-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.$tip = this.el.querySelector('.map-tip');
    this.$list = this.el.querySelector('.city-list');
    this.el.querySelector('.close-btn').addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el && !this.forced) this.close(); });
    this.buildList();
    this.canvas.addEventListener('mousemove', (e) => this.onMove(e));
    this.canvas.addEventListener('mouseleave', () => { this.hover = null; this.$tip.style.display = 'none'; });
    this.canvas.addEventListener('click', (e) => this.onClick(e));
    this.buildBase();
  }

  // destinations: the towns, then the player's houses (not when starving: houses have no food)
  buildList() {
    const w = this.world;
    this.cities = [...w.cities].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ id: c.id, name: c.name, x: c.x, y: c.y }));
    if (!this.forced) {
      for (const key of this.game.homes) {
        const h = w.home(key);
        if (h) this.cities.push({ id: 'home:' + key, name: '🏠 Casa · ' + w.village(h.village).name, x: h.x + (h.w >> 1), y: h.y + h.h, home: true });
      }
    }
    this.$list.innerHTML = '';
    for (const c of this.cities) {
      const b = document.createElement('button');
      b.className = 'city-btn' + (c.home ? ' home' : '');
      b.textContent = c.name;
      b.addEventListener('click', () => this.travel(c));
      b.addEventListener('mouseenter', () => { this.sel = this.cities.indexOf(c); });
      this.$list.appendChild(b);
    }
  }

  buildBase() {
    const w = this.world, S = SCALE;
    const c = document.createElement('canvas');
    c.width = w.W * S; c.height = w.H * S;
    const g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    const cols = TILE_INFO.map((t) => hexToRgb(t.map));
    for (let y = 0; y < w.H; y++) {
      for (let x = 0; x < w.W; x++) {
        const i = w.idx(x, y), t = w.tiles[i];
        let [r, gg, b] = cols[t];
        if (!TILE_INFO[t].water || t === T.RIVER) {
          const j = w.idx(Math.min(w.W - 1, x + 1), Math.min(w.H - 1, y + 1));
          const sh = (w.elev[i] - w.elev[j]) * 6 + w.elev[i] * 0.15;
          const k = 1 + Math.max(-0.25, Math.min(0.25, sh));
          r *= k; gg *= k; b *= k;
        }
        if (w.obj[i] && w.obj[i] !== 7) { r *= 0.85; gg *= 0.85; b *= 0.85; }
        for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
          const o = ((y * S + sy) * c.width + x * S + sx) * 4;
          img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);
    // houses as tiny roofs
    g.fillStyle = '#b5542f';
    for (const s of w.structures) if (s.kind === 'house') g.fillRect(s.x * S, s.y * S, s.w * S, s.h * S);
    this.base = c;
  }

  layout() {
    const maxH = Math.min(window.innerHeight * 0.88, 900);
    const narrow = window.innerWidth < 760;
    const maxW = narrow ? window.innerWidth * 0.92 : window.innerWidth * 0.62;
    const ratio = this.world.W / this.world.H;
    let h = maxH, w = h * ratio;
    if (w > maxW) { w = maxW; h = w / ratio; }
    const dpr = window.devicePixelRatio || 1;
    this.cssW = Math.floor(w); this.cssH = Math.floor(h);
    this.canvas.style.width = this.cssW + 'px';
    this.canvas.style.height = this.cssH + 'px';
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.k = this.canvas.width / this.world.W; // device px per tile
  }

  open(opts = {}) {
    this.forced = !!opts.forced;
    this.el.classList.toggle('forced', this.forced);
    this.buildList();
    this.isOpen = true;
    this.el.classList.add('open');
    this.layout();
    // preselect the nearest town
    const p = this.game.player;
    let best = 0, bd = Infinity;
    this.cities.forEach((c, i) => { const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
    this.sel = best;
    this.render(0);
  }

  close(force = false) {
    if (this.forced && !force) return;
    this.forced = false;
    this.isOpen = false;
    this.el.classList.remove('open');
    this.$tip.style.display = 'none';
  }

  handle(a) {
    if (a === 'map' || a === 'escape') return this.close();
    if (a === 'interact') return this.travel(this.cities[this.sel]);
    if (a.startsWith('dir:')) this.moveSel(a.slice(4));
  }

  moveSel(dir) {
    const cur = this.cities[this.sel];
    const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    let best = -1, bs = Infinity;
    this.cities.forEach((c, i) => {
      if (i === this.sel) return;
      const dx = c.x - cur.x, dy = c.y - cur.y;
      const along = dx * v[0] + dy * v[1];
      if (along <= 0) return;
      const across = Math.abs(dx * v[1] - dy * v[0]);
      const score = along + across * 2;
      if (score < bs) { bs = score; best = i; }
    });
    if (best >= 0) this.sel = best;
  }

  travel(c) {
    if (!c) return;
    this.close(true);
    this.game.teleport(c.id);
  }

  toTile(e) {
    const r = this.canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * this.world.W, ((e.clientY - r.top) / r.height) * this.world.H];
  }

  pick(e) {
    const [tx, ty] = this.toTile(e);
    const r = 7 * (this.world.W / this.cssW);
    let best = null, bd = r * r;
    for (const c of this.cities) { const d = (c.x - tx) ** 2 + (c.y - ty) ** 2; if (d < bd * 1.6) { bd = d; best = { type: 'city', c }; } }
    if (!best) for (const s of this.world.sites) { const d = (s.x - tx) ** 2 + (s.y - ty) ** 2; if (d < bd) { bd = d; best = { type: 'site', s }; } }
    if (!best) for (const v of this.world.villages) { const d = (v.x - tx) ** 2 + (v.y - ty) ** 2; if (d < bd) { bd = d; best = { type: 'village', v }; } }
    return best;
  }

  onMove(e) {
    this.hover = this.pick(e);
    if (!this.hover) { this.$tip.style.display = 'none'; this.canvas.style.cursor = 'default'; return; }
    const hv = this.hover;
    const text = hv.type === 'city' ? `${hv.c.name} — clicca per viaggiare`
      : hv.type === 'village' ? `${hv.v.name} (paese: forno, emporio, mestieri)`
        : this.game.discovered.has(hv.s.id) ? hv.s.name : `??? (${this.world.regionAt(Math.round(hv.s.x), Math.round(hv.s.y)) || 'Sardegna'})`;
    this.$tip.textContent = text;
    this.$tip.style.display = 'block';
    const fr = this.canvas.parentElement.getBoundingClientRect();
    this.$tip.style.left = e.clientX - fr.left + 12 + 'px';
    this.$tip.style.top = e.clientY - fr.top - 8 + 'px';
    this.canvas.style.cursor = hv.type === 'city' ? 'pointer' : 'help';
    if (this.hover.type === 'city') this.sel = this.cities.indexOf(this.hover.c);
  }

  onClick(e) {
    const h = this.pick(e);
    if (h && h.type === 'city') this.travel(h.c);
  }

  render(time) {
    if (!this.isOpen) return;
    const g = this.ctx, k = this.k, w = this.world;
    const dpr = window.devicePixelRatio || 1;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#1c4f80';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.drawImage(this.base, 0, 0, this.canvas.width, this.canvas.height);
    const u = Math.max(2, Math.round(2.2 * dpr));
    // sites
    for (const s of w.sites) {
      const x = Math.round(s.x * k), y = Math.round(s.y * k);
      if (this.game.discovered.has(s.id)) {
        g.fillStyle = '#2b1d14';
        g.beginPath(); g.moveTo(x, y - 3 * u); g.lineTo(x + 3 * u, y); g.lineTo(x, y + 3 * u); g.lineTo(x - 3 * u, y); g.fill();
        g.fillStyle = '#f2c14e';
        g.beginPath(); g.moveTo(x, y - 2 * u); g.lineTo(x + 2 * u, y); g.lineTo(x, y + 2 * u); g.lineTo(x - 2 * u, y); g.fill();
      } else {
        g.fillStyle = 'rgba(43,29,20,0.75)';
        g.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u);
        g.fillStyle = '#e8e0cc';
        g.font = `${Math.round(5 * u)}px "VT323", monospace`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('?', x, y + 0.3 * u);
      }
    }
    // villages
    g.textBaseline = 'middle';
    g.font = `${Math.round(5.5 * u)}px "VT323", monospace`;
    for (const v of w.villages) {
      const x = Math.round(v.x * k), y = Math.round(v.y * k), s = 1.6 * u;
      g.fillStyle = '#2b1d14'; g.fillRect(x - s - u * 0.6, y - s - u * 0.6, (s + u * 0.6) * 2, (s + u * 0.6) * 2);
      g.fillStyle = '#e8dcc0'; g.fillRect(x - s, y - s, s * 2, s * 2);
      g.fillStyle = '#b5542f'; g.fillRect(x - s, y - s, s * 2, s * 0.8);
      const left = v.x > w.W * 0.7;
      g.textAlign = left ? 'right' : 'left';
      const tx = left ? x - s - 2 * u : x + s + 2 * u;
      g.lineWidth = 2.5 * dpr; g.strokeStyle = '#2b1d14'; g.strokeText(v.name, tx, y);
      g.fillStyle = '#e8dcc0'; g.fillText(v.name, tx, y);
    }
    // the player's houses
    for (const key of this.game.homes) {
      const h = w.home(key);
      if (!h) continue;
      const x = Math.round((h.x + 1) * k), y = Math.round(h.y * k) - 7 * u, s = 4 * u;
      g.fillStyle = '#2b1d14'; g.fillRect(x - s - u, y - s - u, (s + u) * 2, (s + u) * 2);
      g.fillStyle = '#7cd07a'; g.fillRect(x - s, y - s, s * 2, s * 2);
      g.drawImage(icon('house'), x - s, y - s, s * 2, s * 2);
    }
    // missions
    for (const mk of this.game.missionMarkers()) {
      const x = Math.round(mk.x * k), y = Math.round(mk.y * k);
      if (mk.type === 'target') {
        g.strokeStyle = '#e04a3a'; g.lineWidth = 1.5 * u;
        g.beginPath(); g.arc(x, y, (5 + Math.sin(time * 5) * 1.2) * u, 0, Math.PI * 2); g.stroke();
      } else {
        const bx = x + 5 * u, by = y - 9 * u;
        g.fillStyle = '#2b1d14'; g.fillRect(bx - 3 * u, by - 4 * u, 6 * u, 8 * u);
        g.fillStyle = mk.type === 'give' ? '#f2c14e' : '#7fe8ff'; g.fillRect(bx - 2 * u, by - 3 * u, 4 * u, 6 * u);
        g.fillStyle = '#2b1d14'; g.font = `${Math.round(7 * u)}px "VT323", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(mk.type === 'give' ? '!' : '?', bx, by + 0.3 * u);
      }
    }
    // towns
    g.font = `${Math.round(7.5 * u)}px "VT323", monospace`;
    g.textBaseline = 'middle';
    this.cities.filter((c) => !c.home).forEach((c) => {
      const x = Math.round(c.x * k), y = Math.round(c.y * k);
      const selected = this.cities[this.sel]?.id === c.id;
      const s = selected ? 4 * u : 3 * u;
      g.fillStyle = '#2b1d14'; g.fillRect(x - s - u, y - s - u, (s + u) * 2, (s + u) * 2);
      g.fillStyle = selected ? (Math.floor(time * 4) % 2 ? '#ffffff' : '#f2c14e') : '#f4ecd8';
      g.fillRect(x - s, y - s, s * 2, s * 2);
      g.fillStyle = '#b5542f'; g.fillRect(x - s, y - s, s * 2, Math.max(1, Math.round(s * 0.7)));
      const left = c.x > w.W * 0.62;
      g.textAlign = left ? 'right' : 'left';
      const tx = left ? x - s - 3 * u : x + s + 3 * u;
      g.lineWidth = 3 * dpr; g.strokeStyle = '#2b1d14';
      g.strokeText(c.name, tx, y);
      g.fillStyle = selected ? '#f2c14e' : '#fff8e8';
      g.fillText(c.name, tx, y);
    });
    // player
    const p = this.game.player;
    const pulse = 3 * u + Math.sin(time * 6) * u;
    g.fillStyle = 'rgba(184,50,42,0.35)';
    g.beginPath(); g.arc(p.x * k, p.y * k, pulse * 1.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2b1d14';
    g.beginPath(); g.arc(p.x * k, p.y * k, 2.6 * u, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e04a3a';
    g.beginPath(); g.arc(p.x * k, p.y * k, 1.8 * u, 0, Math.PI * 2); g.fill();
    // highlight list button
    [...this.$list.children].forEach((b, i) => b.classList.toggle('sel', i === this.sel));
  }
}
