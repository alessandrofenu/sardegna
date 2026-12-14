// Zaino (I), the cassapanca of a house, and the village emporio: one overlay, three modes.
import { ITEMS, TOOLS, MESTIERI, UPGRADES, demandOf, DEMAND_BONUS, itemInfo } from '../data/items.js';
import { iconURL } from '../gfx/icons.js';
import { drawInterior } from '../gfx/interior.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coin = () => `<img src="${iconURL('coin')}" alt="">`;

export class ItemsOverlay {
  constructor(root, game) {
    this.game = game;
    this.isOpen = false;
    this.el = document.createElement('div');
    this.el.className = 'overlay items';
    this.el.innerHTML = `
      <div class="shop-box items-box pixel-box">
        <div class="shop-head"><img class="shop-ic" alt=""><div><h2 class="shop-name"></h2><div class="shop-sub muted"></div></div></div>
        <canvas class="room" width="576" height="288"></canvas>
        <div class="shop-wallet"></div>
        <div class="items-body"></div>
        <div class="shop-msg"></div>
        <div class="shop-foot"><span class="muted small keys"></span><button class="btn close-btn">Esci</button></div>
      </div>`;
    root.appendChild(this.el);
    this.$body = this.el.querySelector('.items-body');
    this.$msg = this.el.querySelector('.shop-msg');
    this.$room = this.el.querySelector('.room');
    this.el.querySelector('.close-btn').addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el) this.close(); });
    this.$body.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      this.sel = +b.closest('[data-row]')?.dataset.row || 0;
      this.act(b.dataset.act, b.dataset.id);
    });
  }

  open(mode, struct) {
    const g = this.game;
    this.mode = mode;
    this.struct = struct;
    this.sel = 0;
    this.isOpen = true;
    this.el.classList.add('open');
    this.el.classList.toggle('home', mode === 'home');
    const place = struct ? g.world.village(struct.village) : null;
    const head = {
      pack: ['pack', 'Zaino', 'Quello che porti con te'],
      home: ['house', 'Sa domo tua', `La tua casa · ${place?.name || ''}`],
      emporio: ['emporio', 'Emporio', `Sa buttega de totu · ${place?.name || ''}`],
    }[mode];
    this.el.querySelector('.shop-ic').src = iconURL(head[0]);
    this.el.querySelector('.shop-name').textContent = head[1];
    this.el.querySelector('.shop-sub').textContent = head[2];
    this.el.querySelector('.keys').textContent = {
      pack: '↑↓ scegli · Invio: mangia · I/Esc: chiudi',
      home: '↑↓ scegli · Invio: sposta · Esc: esci',
      emporio: '↑↓ scegli · Invio: vendi uno · Esc: esci',
    }[mode];
    this.$msg.textContent = {
      pack: g.mestiere ? '' : 'Non hai ancora un mestiere: cerca la Casa dei Mestieri in un paese.',
      home: 'Il fuoco scoppietta. Qui puoi lasciare i tuoi raccolti nella cassapanca, o riposare.',
      emporio: 'Benvenuto! Qui compro di tutto: frutti, pietre, lana...',
    }[mode];
    if (mode === 'emporio') this.demand = demandOf(struct.village);
    this.render();
  }

  close() { this.isOpen = false; this.el.classList.remove('open'); }

  update(time) { if (this.isOpen && this.mode === 'home') drawInterior(this.$room, this.struct.style, time); }

  price(id) {
    const base = ITEMS[id].price;
    return this.mode === 'emporio' && this.demand.includes(id) ? Math.round(base * DEMAND_BONUS) : base;
  }

  row(i, id, n, actions, extra = '') {
    const it = itemInfo(id);
    return `<div class="shop-item${i === this.sel ? ' sel' : ''}" data-row="${i}">
      <img class="fi" src="${iconURL(it.icon)}" alt="">
      <div class="fd"><div class="fn">${esc(it.name)}${n > 1 ? ` <span class="ff">×${n}</span>` : ''} ${extra}</div><div class="fdesc">${esc(it.desc)}</div></div>
      <div class="fb">${actions}</div></div>`;
  }

  render() {
    const g = this.game, rows = [];
    let html = '';
    this.$room.style.display = this.mode === 'home' ? 'block' : 'none';
    this.el.querySelector('.shop-wallet').innerHTML =
      `<span>${coin()} ${g.coins} monete</span><span><img src="${iconURL('pack')}" alt=""> Zaino ${g.packCount()}/${g.packMax}</span>` +
      `<span><img src="${iconURL('pane')}" alt=""> Sazietà ${Math.round(g.hunger)}%</span>`;
    const packIds = Object.keys(g.pack).filter((id) => g.pack[id] > 0 && ITEMS[id]);
    const btn = (act, id, label, dis = false) => `<button class="btn small" data-act="${act}" data-id="${id}" ${dis ? 'disabled' : ''}>${label}</button>`;
    if (this.mode === 'pack') {
      const m = g.mestiere && MESTIERI[g.mestiere];
      html += `<div class="it-sec">Mestiere: ${m ? `<b>${esc(m.name)}</b> — ${esc(m.desc)}` : 'nessuno'}</div>`;
      if (m) html += `<div class="tools">${m.tools.map((t) => `<span title="${esc(TOOLS[t].desc)}"><img src="${iconURL(TOOLS[t].icon)}" alt=""> ${esc(TOOLS[t].name)}</span>`).join('')}</div>`;
      html += '<div class="it-sec">Nello zaino</div>';
      if (!packIds.length) html += '<div class="it-empty">Lo zaino è vuoto.</div>';
      for (const id of packIds) {
        const it = ITEMS[id];
        rows.push({ act: it.food ? 'eat' : null, id });
        html += this.row(rows.length - 1, id, g.pack[id],
          (it.food ? btn('eat', id, `Mangia (+${it.food})`) : '') + btn('drop', id, 'Butta'), `<span class="fp-s">${coin()}${it.price}</span>`);
      }
      const homes = g.homes.map((k) => g.world.home(k)).filter(Boolean);
      html += `<div class="it-sec">Le tue case</div><div class="it-empty">${homes.length ? homes.map((h) => esc(g.world.village(h.village).name)).join(', ') + ' — puoi viaggiare a casa dalla mappa (M).' : 'Nessuna.'}</div>`;
    } else if (this.mode === 'home') {
      const chest = g.chest(this.struct.home);
      const chestIds = Object.keys(chest).filter((id) => chest[id] > 0 && ITEMS[id]);
      html += `<div class="home-acts">${btn('depositAll', '', 'Deposita tutto', !packIds.length)} ${btn('rest', '', 'Riposa accanto al fuoco')}</div>`;
      html += '<div class="it-cols"><div><div class="it-sec">Zaino</div>';
      if (!packIds.length) html += '<div class="it-empty">Vuoto.</div>';
      for (const id of packIds) { rows.push({ act: 'deposit', id }); html += this.row(rows.length - 1, id, g.pack[id], btn('deposit', id, 'Metti →') + btn('depositN', id, 'Tutti →')); }
      html += `</div><div><div class="it-sec"><img class="ic" src="${iconURL('chest')}" alt=""> Cassapanca</div>`;
      if (!chestIds.length) html += '<div class="it-empty">Vuota.</div>';
      for (const id of chestIds) { rows.push({ act: 'take', id }); html += this.row(rows.length - 1, id, chest[id], btn('take', id, '← Prendi') + btn('takeN', id, '← Tutti')); }
      html += '</div></div>';
    } else {
      html += `<div class="it-sec">Oggi cerco: ${this.demand.map((id) => `<b>${esc(ITEMS[id].name)}</b>`).join(' e ')} (pago di più!)</div>`;
      html += `<div class="home-acts">${btn('sellAll', '', 'Vendi tutto lo zaino', !packIds.length)}</div>`;
      if (!packIds.length) html += '<div class="it-empty">Non hai niente da vendere. Scegli un mestiere e raccogli qualcosa!</div>';
      for (const id of packIds) {
        rows.push({ act: 'sell', id });
        const hot = this.demand.includes(id);
        html += this.row(rows.length - 1, id, g.pack[id], btn('sell', id, `Vendi 1 · ${this.price(id)}`) + btn('sellN', id, 'Tutti'),
          `<span class="fp-s${hot ? ' hot' : ''}">${coin()}${this.price(id)}${hot ? ' ★' : ''}</span>`);
      }
      html += '<div class="it-sec">In vendita</div>';
      for (const [id, u] of Object.entries(UPGRADES)) {
        const owned = g.upgrades.includes(id);
        rows.push({ act: owned ? null : 'buy', id });
        html += `<div class="shop-item${rows.length - 1 === this.sel ? ' sel' : ''}" data-row="${rows.length - 1}"><img class="fi" src="${iconURL(u.icon)}" alt="">
          <div class="fd"><div class="fn">${esc(u.name)}</div><div class="fdesc">${esc(u.desc)}</div></div>
          <div class="fb"><div class="fp${g.coins < u.price ? ' poor' : ''}">${coin()}${u.price}</div>${owned ? '<span class="muted">Già tuo</span>' : btn('buy', id, 'Compra', g.coins < u.price)}</div></div>`;
      }
    }
    this.rows = rows;
    this.$body.innerHTML = html;
    this.$body.querySelector('.shop-item.sel')?.scrollIntoView({ block: 'nearest' });
    if (this.mode === 'home') drawInterior(this.$room, this.struct.style, this.game.time);
  }

  act(act, id) {
    const g = this.game;
    let msg = '';
    const moveAll = (from, to) => { for (const k of Object.keys(from)) { if (!from[k]) continue; to[k] = (to[k] || 0) + from[k]; delete from[k]; } };
    switch (act) {
      case 'eat': msg = g.eatItem(id) ? `Mmm, ${ITEMS[id].name}! +${ITEMS[id].food} sazietà.` : 'Sei già sazio!'; break;
      case 'drop': g.packTake(id, 1); msg = `Hai lasciato ${ITEMS[id].name} lungo la strada.`; break;
      case 'deposit': case 'depositN': {
        const n = act === 'deposit' ? 1 : g.pack[id];
        g.packTake(id, n); const c = g.chest(this.struct.home); c[id] = (c[id] || 0) + n;
        msg = `${ITEMS[id].name} nella cassapanca.`; break;
      }
      case 'depositAll': moveAll(g.pack, g.chest(this.struct.home)); msg = 'Hai svuotato lo zaino nella cassapanca.'; break;
      case 'take': case 'takeN': {
        const c = g.chest(this.struct.home), want = act === 'take' ? 1 : c[id];
        const n = Math.min(want, g.packMax - g.packCount());
        if (n <= 0) { msg = 'Lo zaino è pieno.'; break; }
        c[id] -= n; if (!c[id]) delete c[id];
        g.pack[id] = (g.pack[id] || 0) + n;
        msg = `Hai preso ${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}.`; break;
      }
      case 'rest': g.rest(); msg = 'Ti riposi accanto al fuoco. Ti senti pieno di energie: la tua abilità è di nuovo pronta.'; break;
      case 'sell': case 'sellN': {
        const n = act === 'sell' ? 1 : g.pack[id], p = this.price(id) * n;
        g.packTake(id, n); g.earn(p); msg = `Venduto: ${ITEMS[id].name}${n > 1 ? ' ×' + n : ''} per ${p} monete.`; break;
      }
      case 'sellAll': {
        let p = 0;
        for (const k of Object.keys(g.pack)) { if (ITEMS[k]) p += this.price(k) * g.pack[k]; }
        g.pack = {}; g.earn(p); msg = `Hai venduto tutto per ${p} monete. Grazie!`; break;
      }
      case 'buy': {
        const u = UPGRADES[id];
        if (g.upgrades.includes(id)) break;
        if (g.coins < u.price) { msg = `Ti servono ${u.price} monete.`; break; }
        g.spend(u.price); g.upgrades.push(id); u.apply(g); msg = `Hai comprato: ${u.name}!`; break;
      }
      default: return;
    }
    if (msg) this.$msg.textContent = msg;
    g.dirty = true;
    g.save();
    this.render();
  }

  handle(a) {
    if (a === 'escape' || (a === 'inventory' && this.mode === 'pack')) return this.close();
    const n = this.rows.length;
    if (!n) return;
    if (a === 'dir:up') { this.sel = (this.sel - 1 + n) % n; this.render(); }
    else if (a === 'dir:down') { this.sel = (this.sel + 1) % n; this.render(); }
    else if (a === 'interact') { const r = this.rows[this.sel]; if (r?.act) this.act(r.act, r.id); }
  }
}
