// Food shop: buy typical Sardinian food, eat it now or keep it in the bisaccia.
import { FOODS, SHOP_TYPES, shopMenu } from '../data/foods.js';
import { iconURL } from '../gfx/icons.js';
import { BAG_MAX } from './hud.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class ShopOverlay {
  constructor(root, game) {
    this.game = game;
    this.isOpen = false;
    this.el = document.createElement('div');
    this.el.className = 'overlay shop';
    this.el.innerHTML = `
      <div class="shop-box pixel-box">
        <div class="shop-head"><img class="shop-ic" alt=""><div><h2 class="shop-name"></h2><div class="shop-sub muted"></div></div></div>
        <div class="shop-wallet"></div>
        <div class="shop-list"></div>
        <div class="shop-msg"></div>
        <div class="shop-foot"><span class="muted small">↑↓ scegli · Invio: mangia · F: nella bisaccia · Esc: esci</span><button class="btn close-btn">Esci</button></div>
      </div>`;
    root.appendChild(this.el);
    this.$list = this.el.querySelector('.shop-list');
    this.$msg = this.el.querySelector('.shop-msg');
    this.el.querySelector('.close-btn').addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el) this.close(); });
  }

  open(struct) {
    const t = SHOP_TYPES[struct.shop];
    const town = this.game.world.city(struct.city);
    this.items = shopMenu(struct.shop, struct.city);
    this.sel = 0;
    this.el.querySelector('.shop-ic').src = iconURL(t.icon);
    this.el.querySelector('.shop-name').textContent = t.name;
    this.el.querySelector('.shop-sub').textContent = `${t.sub} · ${town.name}`;
    this.$msg.textContent = 'Benvenuto! Cosa ti preparo?';
    this.isOpen = true;
    this.el.classList.add('open');
    this.render();
  }

  close() { this.isOpen = false; this.el.classList.remove('open'); }

  render() {
    const g = this.game;
    this.el.querySelector('.shop-wallet').innerHTML =
      `<span><img src="${iconURL('coin')}" alt=""> ${g.coins} monete</span>` +
      `<span><img src="${iconURL('pane')}" alt=""> Sazietà ${Math.round(g.hunger)}%</span>` +
      `<span><img src="${iconURL('bag')}" alt=""> Bisaccia ${g.bag.length}/${BAG_MAX}</span>`;
    this.$list.innerHTML = this.items.map((id, i) => {
      const f = FOODS[id];
      const poor = g.coins < f.price;
      return `<div class="shop-item${i === this.sel ? ' sel' : ''}" data-i="${i}">
        <img class="fi" src="${iconURL(f.icon)}" alt="">
        <div class="fd"><div class="fn">${esc(f.name)} <span class="ff">+${f.food} sazietà</span></div><div class="fdesc">${esc(f.desc)}</div></div>
        <div class="fb"><div class="fp${poor ? ' poor' : ''}"><img src="${iconURL('coin')}" alt="">${f.price}</div>
          <button class="btn small" data-act="eat" data-i="${i}" ${poor ? 'disabled' : ''}>Mangia</button>
          ${f.portable ? `<button class="btn small" data-act="bag" data-i="${i}" ${poor || g.bag.length >= BAG_MAX ? 'disabled' : ''}>Bisaccia</button>` : ''}
        </div></div>`;
    }).join('');
    for (const b of this.$list.querySelectorAll('button[data-act]')) {
      b.addEventListener('click', () => { this.sel = +b.dataset.i; this.buy(b.dataset.act); });
    }
    for (const row of this.$list.querySelectorAll('.shop-item')) row.addEventListener('mouseenter', () => { this.sel = +row.dataset.i; this.highlight(); });
    this.$list.children[this.sel]?.scrollIntoView({ block: 'nearest' });
  }

  highlight() { [...this.$list.children].forEach((r, i) => r.classList.toggle('sel', i === this.sel)); }

  buy(mode) {
    const id = this.items[this.sel], f = FOODS[id], g = this.game;
    if (g.coins < f.price) { this.$msg.textContent = `Ti servono ${f.price} monete. Esplora l'isola e completa missioni per guadagnarne!`; return; }
    if (mode === 'bag') {
      if (!f.portable) { this.$msg.textContent = 'Questo va mangiato caldo, qui e subito!'; return; }
      if (g.bag.length >= BAG_MAX) { this.$msg.textContent = 'La tua bisaccia è piena.'; return; }
      g.spend(f.price);
      g.bag.push(id);
      this.$msg.textContent = `${f.name} nella bisaccia. Premi F per mangiarlo durante il viaggio.`;
    } else {
      if (g.hunger >= 99) { this.$msg.textContent = 'Sei già sazio! Magari mettilo nella bisaccia.'; return; }
      g.spend(f.price);
      g.eat(id);
      this.$msg.textContent = `Mmm, ${f.name}! +${f.food} sazietà.`;
    }
    g.save();
    this.render();
  }

  handle(a) {
    if (a === 'escape') return this.close();
    if (a === 'dir:up') { this.sel = (this.sel - 1 + this.items.length) % this.items.length; this.render(); }
    else if (a === 'dir:down') { this.sel = (this.sel + 1) % this.items.length; this.render(); }
    else if (a === 'interact') this.buy('eat');
    else if (a === 'eat') this.buy('bag');
  }
}
