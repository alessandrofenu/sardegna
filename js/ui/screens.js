// Title screen, character creator, journal and pause menu.
import { ARCHETYPES, APPEARANCE, defaultCharacter, randomCharacter } from '../data/archetypes.js';
import { buildCharacterSheet, FRAME_W, FRAME_H, DIR_ROW } from '../gfx/characters.js';
import { ITEMS, FAUNA, MESTIERI } from '../data/items.js';
import { iconURL } from '../gfx/icons.js';

function el(html) {
  const d = document.createElement('div');
  d.innerHTML = html.trim();
  return d.firstChild;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------- title
export class TitleScreen {
  constructor(root, { hasSave, onNew, onContinue }) {
    this.el = el(`
      <div class="overlay title-screen open">
        <div class="title-box">
          <div class="logo">SARDIGNA</div>
          <div class="logo-sub">Terra de Nuraghes</div>
          <p class="tagline">Un viaggio a piedi nell'isola dei nuraghi, delle janas e dei giganti di pietra.</p>
          <div class="title-btns">
            ${hasSave ? '<button class="btn primary" data-a="continue">Continua il viaggio</button>' : ''}
            <button class="btn ${hasSave ? '' : 'primary'}" data-a="new">Nuova avventura</button>
          </div>
          <p class="muted small">Frecce/WASD per muoverti · E per interagire · M per la mappa</p>
        </div>
      </div>`);
    root.appendChild(this.el);
    this.el.querySelector('[data-a=new]').addEventListener('click', () => {
      if (hasSave && !confirm('Iniziare una nuova avventura? Il viaggio salvato andrà perso.')) return;
      this.close(); onNew();
    });
    this.el.querySelector('[data-a=continue]')?.addEventListener('click', () => { this.close(); onContinue(); });
    this.onKey = (e) => {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.el.querySelector('.btn.primary').click(); }
    };
    window.addEventListener('keydown', this.onKey);
  }

  close() {
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
  }
}

// ---------------------------------------------------------------- creator
const OPTS = [
  { key: 'archetype', label: 'Archetipo', list: ARCHETYPES.map((a) => a.name) },
  { key: 'skin', label: 'Pelle', list: APPEARANCE.skin.map((x) => x.name) },
  { key: 'hairStyle', label: 'Capelli', list: APPEARANCE.hairStyle.map((x) => x.name) },
  { key: 'hairColor', label: 'Colore capelli', list: APPEARANCE.hairColor.map((x) => x.name) },
  { key: 'tunic', label: 'Tunica', list: APPEARANCE.tunic.map((x) => x.name) },
  { key: 'cloak', label: 'Mantello', list: APPEARANCE.cloak.map((x) => x.name) },
  { key: 'headgear', label: 'Copricapo', list: APPEARANCE.headgear.map((x) => x.name) },
];

export class CreatorScreen {
  constructor(root, { initial, onDone }) {
    this.cfg = { ...(initial || defaultCharacter()) };
    this.onDone = onDone;
    this.dir = 'down';
    this.autoRotate = true;
    this.el = el(`
      <div class="overlay creator open">
        <div class="creator-box pixel-box">
          <h2>Crea il tuo viaggiatore</h2>
          <div class="creator-grid">
            <div class="preview">
              <canvas class="pv"></canvas>
              <div class="pv-btns"><button class="btn small" data-rot="-1">⟲</button><button class="btn small" data-rot="1">⟳</button></div>
              <div class="arch-desc"></div>
            </div>
            <div class="opts">
              <label class="opt name-opt"><span>Nome</span><input class="name" maxlength="14" value="${esc(this.cfg.name)}" spellcheck="false"></label>
              ${OPTS.map((o) => `
                <div class="opt" data-key="${o.key}">
                  <span>${o.label}</span>
                  <div class="picker"><button class="arrow" data-d="-1">◀</button><span class="val"></span><button class="arrow" data-d="1">▶</button></div>
                </div>`).join('')}
              <div class="creator-actions">
                <button class="btn" data-a="random">Casuale</button>
                <button class="btn primary" data-a="start">Inizia il viaggio ▶</button>
              </div>
            </div>
          </div>
        </div>
      </div>`);
    root.appendChild(this.el);
    this.canvas = this.el.querySelector('.pv');
    this.canvas.width = FRAME_W * 10;
    this.canvas.height = FRAME_H * 10;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    for (const row of this.el.querySelectorAll('.opt[data-key]')) {
      for (const b of row.querySelectorAll('.arrow')) b.addEventListener('click', () => this.step(row.dataset.key, +b.dataset.d));
    }
    this.el.querySelectorAll('[data-rot]').forEach((b) => b.addEventListener('click', () => {
      const order = ['down', 'left', 'up', 'right'];
      this.autoRotate = false;
      this.dir = order[(order.indexOf(this.dir) + +b.dataset.rot + 4) % 4];
    }));
    this.$name = this.el.querySelector('.name');
    this.$name.addEventListener('input', () => { this.cfg.name = this.$name.value; });
    this.el.querySelector('[data-a=random]').addEventListener('click', () => {
      const name = this.cfg.name;
      this.cfg = { ...randomCharacter(), name };
      this.refresh();
    });
    this.el.querySelector('[data-a=start]').addEventListener('click', () => this.finish());
    this.onKey = (e) => {
      if (document.activeElement === this.$name) { if (e.code === 'Enter') this.$name.blur(); return; }
      if (e.code === 'Enter') { e.preventDefault(); this.finish(); }
    };
    window.addEventListener('keydown', this.onKey);
    this.refresh();
    this.t = 0;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      this.t += (now - last) / 1000; last = now;
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  step(key, d) {
    const o = OPTS.find((x) => x.key === key);
    this.cfg[key] = (this.cfg[key] + d + o.list.length) % o.list.length;
    this.refresh();
  }

  refresh() {
    for (const row of this.el.querySelectorAll('.opt[data-key]')) {
      const o = OPTS.find((x) => x.key === row.dataset.key);
      row.querySelector('.val').textContent = o.list[this.cfg[o.key]];
    }
    const a = ARCHETYPES[this.cfg.archetype];
    this.el.querySelector('.arch-desc').innerHTML = `<b>${esc(a.name)}</b><br>${esc(a.desc)}<br><span class="ab">Abilità: ${esc(a.ability.name)}</span> — ${esc(a.ability.desc)}`;
    this.sheet = buildCharacterSheet(this.cfg);
  }

  draw() {
    const g = this.ctx;
    const order = ['down', 'left', 'up', 'right'];
    if (this.autoRotate) this.dir = order[Math.floor(this.t / 1.6) % 4];
    const frame = [1, 0, 2, 0][Math.floor(this.t * 5) % 4];
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.fillStyle = 'rgba(40,30,10,0.25)';
    g.beginPath(); g.ellipse(80, 232, 50, 9, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(this.sheet, frame * FRAME_W, DIR_ROW[this.dir] * FRAME_H, FRAME_W, FRAME_H, 0, 0, FRAME_W * 10, FRAME_H * 10);
  }

  finish() {
    if (!this.cfg.name.trim()) this.cfg.name = 'Nurak';
    this.cfg.name = this.cfg.name.trim().slice(0, 14);
    this.running = false;
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
    this.onDone(this.cfg);
  }
}

// ---------------------------------------------------------------- journal
export class Journal {
  constructor(root, world, game) {
    this.world = world;
    this.game = game;
    this.isOpen = false;
    this.tab = 'siti';
    this.el = el(`<div class="overlay journal"><div class="journal-box pixel-box">
      <div class="j-tabs"><button class="j-tab" data-t="siti">Siti</button><button class="j-tab" data-t="missioni">Missioni</button><button class="j-tab" data-t="natura">Natura</button></div>
      <div class="j-count"></div><div class="j-list"></div><button class="btn close-btn">Chiudi</button></div></div>`);
    root.appendChild(this.el);
    this.el.querySelector('.close-btn').addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el) this.close(); });
    for (const b of this.el.querySelectorAll('.j-tab')) b.addEventListener('click', () => { this.tab = b.dataset.t; this.render(); });
  }

  open(tab) {
    if (tab) this.tab = tab;
    this.isOpen = true;
    this.el.classList.add('open');
    this.render();
  }

  handle(a) {
    const tabs = ['siti', 'missioni', 'natura'];
    if (a === 'dir:left' || a === 'dir:right') { this.tab = tabs[(tabs.indexOf(this.tab) + (a === 'dir:right' ? 1 : 2)) % 3]; this.render(); return; }
    if (a === 'journal' || a === 'escape' || a === 'interact') this.close();
  }

  render() {
    for (const b of this.el.querySelectorAll('.j-tab')) b.classList.toggle('on', b.dataset.t === this.tab);
    const $c = this.el.querySelector('.j-count'), $l = this.el.querySelector('.j-list');
    const g = this.game, w = this.world;
    if (this.tab === 'siti') {
      const d = g.discovered;
      $c.textContent = `${d.size} siti scoperti su ${w.sites.length}`;
      const items = [...w.sites].sort((a, b) => (d.has(b.id) - d.has(a.id)) || a.name.localeCompare(b.name));
      $l.innerHTML = items.map((s) => d.has(s.id)
        ? `<div class="j-item"><div class="j-name">◆ ${esc(s.name)}</div><div class="j-meta">${esc(s.where)} · ${esc(s.era)}</div><div class="j-text">${esc(s.lore[0])}</div></div>`
        : `<div class="j-item unk"><div class="j-name">? ? ?</div><div class="j-meta">Da qualche parte: ${esc(w.regionAt(Math.round(s.x), Math.round(s.y)) || 'Sardegna')}</div></div>`).join('');
      return;
    }
    if (this.tab === 'natura') {
      const nItems = Object.keys(ITEMS).length, nFauna = Object.keys(FAUNA).length;
      $c.textContent = `Raccolti ${g.found.size}/${nItems} · Animali osservati ${g.seen.size}/${nFauna}`;
      let html = '';
      for (const [cat, m] of Object.entries(MESTIERI)) {
        html += `<div class="it-sec">${esc(m.title)} <span class="muted">(${esc(m.name)})</span></div>`;
        for (const [id, it] of Object.entries(ITEMS)) {
          if (it.cat !== cat) continue;
          html += g.found.has(id)
            ? `<div class="j-item"><div class="j-name"><img class="ic" src="${iconURL(it.icon)}" alt=""> ${esc(it.name)}</div><div class="j-text">${esc(it.desc)}</div></div>`
            : `<div class="j-item unk"><div class="j-name">? ? ?</div><div class="j-meta">Da scoprire con il mestiere di ${esc(m.name)}</div></div>`;
        }
      }
      html += '<div class="it-sec">Animali</div>';
      for (const [id, f] of Object.entries(FAUNA)) {
        html += g.seen.has(id)
          ? `<div class="j-item"><div class="j-name">${esc(f.name)}${f.wild ? ' <span class="muted">· selvatico</span>' : ''}</div><div class="j-text">${esc(f.fact)}</div></div>`
          : `<div class="j-item unk"><div class="j-name">? ? ?</div><div class="j-meta">${f.wild ? 'Un animale selvatico: avvicinati piano e premi E' : 'Un animale da cortile o da pascolo'}</div></div>`;
      }
      $l.innerHTML = html;
      return;
    }
    const all = g.missionList();
    const done = all.filter((m) => m.state === 'done').length;
    $c.textContent = `Missioni completate: ${done} su ${all.length} · Cerca il simbolo ! sulla mappa e sopra le persone.`;
    const order = { active: 0, available: 1, done: 2, locked: 3 };
    $l.innerHTML = all.sort((a, b) => order[a.state] - order[b.state]).map((m) => {
      if (m.state === 'locked') return `<div class="j-item unk"><div class="j-name">? ? ?</div><div class="j-meta">Più avanti: ${esc(m.giverLabel)} avrà altre storie per te</div></div>`;
      if (m.state === 'available') return `<div class="j-item unk"><div class="j-name">! ${esc(m.title)}</div><div class="j-meta">Parla con: ${esc(m.giverLabel)}</div></div>`;
      const clues = m.clues.map((c) => `<div class="j-clue">📜 ${esc(c)}</div>`).join('');
      if (m.state === 'active') return `<div class="j-item"><div class="j-name">▶ ${esc(m.title)}</div><div class="j-meta">${esc(m.objective)}</div>${clues}</div>`;
      return `<div class="j-item done"><div class="j-name">✔ ${esc(m.title)}</div><div class="j-meta">Completata · ${m.reward} monete</div><div class="j-text">${esc(m.outro)}</div></div>`;
    }).join('');
  }

  close() { this.isOpen = false; this.el.classList.remove('open'); }
}

// ---------------------------------------------------------------- menu
export class Menu {
  constructor(root, { onNew, onSave }) {
    this.isOpen = false;
    this.el = el(`
      <div class="overlay menu">
        <div class="menu-box pixel-box">
          <h2>Pausa</h2>
          <table class="controls">
            <tr><td>Frecce / WASD</td><td>muoviti (tocca per girarti)</td></tr>
            <tr><td>Shift</td><td>corri</td></tr>
            <tr><td>E / Spazio / Invio</td><td>interagisci</td></tr>
            <tr><td>Q</td><td>abilità</td></tr>
            <tr><td>M</td><td>mappa e viaggio rapido</td></tr>
            <tr><td>J</td><td>diario: siti e missioni</td></tr>
            <tr><td>F</td><td>mangia dalla bisaccia</td></tr>
            <tr><td>I</td><td>zaino: raccolti e mestiere</td></tr>
          </table>
          <div class="menu-btns">
            <button class="btn primary" data-a="resume">Riprendi</button>
            <button class="btn" data-a="save">Salva</button>
            <button class="btn" data-a="new">Nuova avventura</button>
          </div>
          <div class="muted small saved-msg"></div>
        </div>
      </div>`);
    root.appendChild(this.el);
    this.el.querySelector('[data-a=resume]').addEventListener('click', () => this.close());
    this.el.querySelector('[data-a=save]').addEventListener('click', () => { onSave(); this.el.querySelector('.saved-msg').textContent = 'Viaggio salvato.'; });
    this.el.querySelector('[data-a=new]').addEventListener('click', () => { if (confirm('Ricominciare da capo? Il viaggio salvato andrà perso.')) onNew(); });
  }

  open() { this.isOpen = true; this.el.querySelector('.saved-msg').textContent = ''; this.el.classList.add('open'); }

  close() { this.isOpen = false; this.el.classList.remove('open'); }
}
