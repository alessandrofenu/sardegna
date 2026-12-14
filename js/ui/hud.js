// In-game HUD: location, counters, coins, hunger, bag, ability, mission tracker, banners.
import { makeCanvas, rect, px } from '../gfx/pixel.js';
import { iconURL } from '../gfx/icons.js';
import { FOODS } from '../data/foods.js';
import { MESTIERI } from '../data/items.js';
import { icon } from '../gfx/icons.js';

export const BAG_MAX = 5;
const BAG_SLOTS = 8; // with the bigger bisaccia from the emporio

function mapIcon() {
  const [c, g] = makeCanvas(16, 16);
  rect(g, 1, 2, 14, 12, '#3b2a1a');
  rect(g, 2, 3, 12, 10, '#e9d7a8');
  rect(g, 2, 3, 1, 10, '#c9b27c'); rect(g, 13, 3, 1, 10, '#c9b27c');
  const isl = ['..##..', '.####.', '.####.', '.#####', '..###.', '.####.', '.###..', '..#...'];
  isl.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') px(g, 5 + x, 4 + y, '#5f9742'); }));
  px(g, 8, 8, '#b8322a');
  return c;
}

function bookIcon() {
  const [c, g] = makeCanvas(16, 16);
  rect(g, 2, 2, 12, 12, '#3b2a1a');
  rect(g, 3, 3, 10, 10, '#8a3d22');
  rect(g, 4, 4, 1, 8, '#c05e36');
  rect(g, 6, 5, 5, 1, '#e8c46a'); rect(g, 6, 7, 4, 1, '#e8c46a');
  px(g, 8, 10, '#e8c46a'); px(g, 7, 9, '#e8c46a'); px(g, 9, 9, '#e8c46a');
  return c;
}

export class Hud {
  constructor(root, handlers) {
    this.handlers = handlers;
    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="hud-left">
        <div class="hud-loc pixel-box small"><div class="loc-main">—</div><div class="loc-sub"></div></div>
        <div class="hud-count pixel-box small"></div>
        <div class="hud-stats pixel-box small">
          <div class="st-row" title="Monete d'oro"><img class="ic" src="${iconURL('coin')}" alt=""><span class="coins">0</span><span class="coin-pop"></span></div>
          <div class="st-row" title="Sazietà: quando arriva a zero devi andare a mangiare in città"><img class="ic" src="${iconURL('pane')}" alt=""><div class="hunger-bar"><div class="hunger-fill"></div></div></div>
          <div class="bag" title="Bisaccia: clicca un cibo (o premi F) per mangiarlo"></div>
          <div class="st-row pack-row" title="Zaino (I): i tuoi raccolti"><img class="ic pack-ic" alt=""><span class="pack-n"></span><span class="mestiere"></span></div>
        </div>
        <div class="hud-ability pixel-box small"><div class="ab-name"></div><div class="ab-bar"><div class="ab-fill"></div></div><div class="ab-msg"></div></div>
      </div>
      <div class="hud-btns">
        <button class="icon-btn" data-a="inventory" title="Zaino (I)"></button>
        <button class="icon-btn" data-a="journal" title="Diario (J)"></button>
        <button class="icon-btn" data-a="map" title="Mappa (M)"></button>
        <button class="icon-btn txt" data-a="menu" title="Menu (Esc)">≡</button>
      </div>
      <div class="hud-mission pixel-box small" title="Missione attiva (J per il diario)"><div class="ms-label">Missione</div><div class="ms-title"></div><div class="ms-obj"></div></div>
      <div class="hud-banner"><div class="bn-title"></div><div class="bn-sub"></div></div>
      <div class="hud-hint"></div>`;
    root.appendChild(this.el);
    this.el.querySelector('[data-a=map]').appendChild(mapIcon());
    this.el.querySelector('[data-a=journal]').appendChild(bookIcon());
    const packC = document.createElement('canvas'); packC.width = 16; packC.height = 16;
    packC.getContext('2d').drawImage(icon('pack'), 0, 0);
    this.el.querySelector('[data-a=inventory]').appendChild(packC);
    this.el.querySelector('.pack-ic').src = iconURL('pack');
    this.$packN = this.el.querySelector('.pack-n');
    this.$mestiere = this.el.querySelector('.mestiere');
    this.el.querySelector('.pack-row').addEventListener('click', (e) => { e.stopPropagation(); handlers.inventory?.(); });
    for (const b of this.el.querySelectorAll('[data-a]')) b.addEventListener('click', (e) => { e.stopPropagation(); handlers[b.dataset.a]?.(); b.blur(); });
    this.$locMain = this.el.querySelector('.loc-main');
    this.$locSub = this.el.querySelector('.loc-sub');
    this.$count = this.el.querySelector('.hud-count');
    this.$coins = this.el.querySelector('.coins');
    this.$coinPop = this.el.querySelector('.coin-pop');
    this.$hunger = this.el.querySelector('.hunger-fill');
    this.$bag = this.el.querySelector('.bag');
    this.$abName = this.el.querySelector('.ab-name');
    this.$abFill = this.el.querySelector('.ab-fill');
    this.$abMsg = this.el.querySelector('.ab-msg');
    this.$mission = this.el.querySelector('.hud-mission');
    this.$mission.addEventListener('click', () => handlers.missions?.());
    this.$banner = this.el.querySelector('.hud-banner');
    this.$hint = this.el.querySelector('.hud-hint');
    this.bannerTimer = 0;
    this.bagKey = '';
    for (let i = 0; i < BAG_SLOTS; i++) {
      const s = document.createElement('button');
      s.className = 'bag-slot';
      s.addEventListener('click', (e) => { e.stopPropagation(); handlers.eatBag?.(i); s.blur(); });
      this.$bag.appendChild(s);
    }
  }

  show(v = true) { this.el.classList.toggle('visible', v); }

  setLocation(main, sub) {
    if (this.$locMain.textContent !== main) this.$locMain.textContent = main;
    if (this.$locSub.textContent !== (sub || '')) this.$locSub.textContent = sub || '';
  }

  setCount(n, total, missionsDone, missionsTotal) {
    const t = `Siti ${n}/${total} · Missioni ${missionsDone}/${missionsTotal}`;
    if (this.$count.textContent !== t) this.$count.textContent = t;
  }

  setStats(coins, hunger, bag, bagMax = BAG_MAX, pack = null) {
    if (pack) {
      const t = `${pack.n}/${pack.max}`;
      if (this.$packN.textContent !== t) this.$packN.textContent = t;
      this.$packN.classList.toggle('full', pack.n >= pack.max);
      const m = pack.mestiere ? MESTIERI[pack.mestiere].name : 'nessun mestiere';
      if (this.$mestiere.textContent !== m) this.$mestiere.textContent = m;
    }
    const c = String(coins);
    if (this.$coins.textContent !== c) this.$coins.textContent = c;
    this.$hunger.style.width = Math.max(0, Math.min(100, hunger)) + '%';
    this.$hunger.classList.toggle('low', hunger <= 25);
    this.$hunger.classList.toggle('empty', hunger <= 0);
    const key = bag.join(',') + '/' + bagMax;
    if (key !== this.bagKey) {
      this.bagKey = key;
      [...this.$bag.children].forEach((s, i) => {
        s.style.display = i < bagMax ? '' : 'none';
        const f = FOODS[bag[i]];
        s.innerHTML = f ? `<img src="${iconURL(f.icon)}" alt="">` : '';
        s.title = f ? `${f.name} (+${f.food}) — clicca per mangiare` : 'vuoto';
        s.classList.toggle('full', !!f);
      });
    }
  }

  coinPop(n) {
    this.$coinPop.textContent = (n > 0 ? '+' : '') + n;
    this.$coinPop.classList.remove('on');
    void this.$coinPop.offsetWidth;
    this.$coinPop.classList.add('on');
  }

  setMission(title, objective, extra) {
    if (!title) { this.$mission.classList.remove('on'); return; }
    this.$mission.classList.add('on');
    const t = title + (extra ? `  (+${extra})` : '');
    if (this.el.querySelector('.ms-title').textContent !== t) this.el.querySelector('.ms-title').textContent = t;
    if (this.el.querySelector('.ms-obj').textContent !== objective) this.el.querySelector('.ms-obj').textContent = objective;
  }

  setAbility(name, frac, active, msg) {
    const label = `[Q] ${name}`;
    if (this.$abName.textContent !== label) this.$abName.textContent = label;
    this.$abFill.style.width = Math.round(frac * 100) + '%';
    this.$abFill.classList.toggle('active', active);
    if (this.$abMsg.textContent !== (msg || '')) this.$abMsg.textContent = msg || '';
  }

  banner(title, sub = '', ms = 2800) {
    this.el.querySelector('.bn-title').textContent = title;
    this.el.querySelector('.bn-sub').textContent = sub;
    this.$banner.classList.remove('on');
    void this.$banner.offsetWidth;
    this.$banner.classList.add('on');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.$banner.classList.remove('on'), ms);
  }

  hint(text) { if (this.$hint.textContent !== text) this.$hint.textContent = text; }
}
