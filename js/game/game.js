// Core game: state, movement, interaction, discovery, abilities and rendering.
import { TILE, WALK_SPEED, RUN_SPEED, DASH_SPEED, KM_PER_TILE, lonToX, latToY, kmToTiles } from '../config.js';
import { T, TILE_INFO, O, O_NAME } from '../world/tiles.js';
import { hash2, mulberry32 } from '../util/rng.js';
import { buildTileArt, VARIANTS, WATER_FRAMES } from '../gfx/tileart.js';
import { buildObjectArt, makeHouse, makeFountain, makeShop, makeSign, makeHomeHouse, makeEmporio, makeMestieri } from '../gfx/objects.js';
import { buildAnimalArt } from '../gfx/animals.js';
import { icon } from '../gfx/icons.js';
import { ITEMS, TOOLS, MESTIERI, FAUNA, TREE_YIELD, REGION_STONE, RARE_STONES, QUARTZ_CHANCE, REGROW, PACK_START, HOUSE_PRICE, UPGRADES } from '../data/items.js';
import { PEOPLE, BUSY, FAMILY } from '../data/people.js';
import { ItemsOverlay } from '../ui/items.js';
import { FOODS, SHOP_TYPES, CHEAPEST_FOOD } from '../data/foods.js';
import { MISSIONS, mission, chainOf, stepPlace } from '../data/missions.js';
import { ShopOverlay } from '../ui/shop.js';
import { buildLandmarkArt } from '../gfx/landmarks.js';
import { buildCharacterSheet, FRAME_W, FRAME_H, DIR_ROW } from '../gfx/characters.js';
import { ARCHETYPES, randomCharacter } from '../data/archetypes.js';
import { Dialog } from '../ui/dialog.js';
import { Hud, BAG_MAX } from '../ui/hud.js';
import { MapOverlay } from '../ui/mapOverlay.js';
import { Journal, Menu } from '../ui/screens.js';
import { writeSave } from '../save.js';

const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const COMPASS = ['est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest', 'nord', 'nord-est'];

// Economy & hunger tuning
const HUNGER_PER_SEC = 0.08;      // sazietà lost per second (while not in a menu)
const HUNGER_PER_TILE = 0.045;    // extra per tile walked (v0.5: tiles are half as long as before)
const HUNGER_PER_TILE_RUN = 0.07; // extra per tile when running/dashing
const PASSIVE_COIN_EVERY = 12;    // seconds per passive coin (enough to never stay stuck)
const COINS_DISCOVER = 10;
const COINS_NEW_TOWN = 5;
const COINS_NEW_SPECIES = 8;     // a Pastore observing a species for the first time
const SIM_RADIUS = 36;           // people and animals farther than this (tiles) from the player stand still
const START_COINS = 15;

const HOUSE_LINES = [
  'La porta è chiusa. Da dentro arriva profumo di pane carasau.',
  'Qualcuno dentro sta suonando le launeddas.',
  'Senti l\'odore del mirto e del formaggio stagionato. Nessuno risponde.',
  'Una nonna dalla finestra ti saluta: "Deus ti salvet!"',
  'La porta è chiusa. Sul davanzale fioriscono i gerani.',
  'Senti un telaio che batte: qualcuno sta tessendo un tappeto.',
];

// tiles per second of the roaming animals
const ANIMAL_SPEED = { pecora: 1.6, capra: 2.2, gallina: 1.6, asino: 1.5, lepre: 5.5, pernice: 3.2, cinghiale: 3.2, muflone: 3.8, cervo: 3.6, cavallino: 3.2 };

export class Game {
  constructor(canvas, uiRoot, world, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.input = input;
    this.mode = 'title';
    this.time = 0;
    this.zoom = 3;

    this.tileArt = buildTileArt();
    this.objArt = buildObjectArt();
    this.lmArt = buildLandmarkArt();
    const fountain = makeFountain();
    const sign = makeSign();
    const houses = new Map();
    for (const s of world.structures) {
      if (s.kind === 'house') {
        const key = `${s.w}x${s.h}:${s.style % 64}`;
        if (!houses.has(key)) houses.set(key, makeHouse(s.w, s.h, s.style % 64));
        s.img = houses.get(key);
      } else if (s.kind === 'shop') {
        const key = `shop:${s.shop}:${s.style % 16}`;
        if (!houses.has(key)) houses.set(key, makeShop(SHOP_TYPES[s.shop].awning, SHOP_TYPES[s.shop].icon, s.style % 16));
        s.img = houses.get(key);
      } else if (s.kind === 'fountain') s.img = fountain;
      else if (s.kind === 'sign') s.img = sign;
      else if (s.kind === 'emporio' || s.kind === 'mestieri') {
        const key = `${s.kind}:${s.style % 16}`;
        if (!houses.has(key)) houses.set(key, s.kind === 'emporio' ? makeEmporio(s.style % 16) : makeMestieri(s.style % 16));
        s.img = houses.get(key);
      } else s.img = this.lmArt[s.kind];
      if (s.kind === 'house' && s.home) {
        const key = `home:${s.w}x${s.h}:${s.style % 64}`;
        if (!houses.has(key)) houses.set(key, makeHomeHouse(s.w, s.h, s.style % 64));
        s.img = houses.get(key);
      }
    }
    this.animalArt = buildAnimalArt();
    for (const e of [...world.npcs, ...world.animals]) { e.px = e.x * TILE; e.py = e.y * TILE; e.idle = Math.random() * 4; e.steps = 0; }
    // rare stones, in tiles
    this.rareStones = RARE_STONES.map((r) => ({ ...r, x: lonToX(r.lon), y: latToY(r.lat), R: kmToTiles(r.km) }));
    const N = world.W * world.H;
    this.variant = new Uint8Array(N);
    for (let i = 0; i < N; i++) this.variant[i] = Math.floor(hash2(i % world.W, (i / world.W) | 0, 77) * VARIANTS);

    for (const n of world.npcs) {
      const r = mulberry32(n.seed);
      n.sheet = buildCharacterSheet(randomCharacter(r), { noItem: true });
      n.turnT = 2 + r() * 4;
    }

    this.player = { x: 0, y: 0, px: 0, py: 0, dir: 'down', moving: false, t: 0, carry: 0, parity: 0, speed: WALK_SPEED, turnLock: 0 };
    this.discovered = new Set();
    this.visited = new Set();
    this.coins = 0;
    this.hunger = 100;
    this.bag = [];
    this.bagMax = BAG_MAX;
    this.pack = {};
    this.packMax = PACK_START;
    this.chests = {};
    this.homes = [];
    this.mestiere = null;
    this.upgrades = [];
    this.found = new Set();   // goods gathered at least once
    this.seen = new Set();    // animal species observed
    this.harvested = new Map(); // key -> game time when it gives again
    this.floaters = [];
    this.missions = {};
    this.trackedMission = null;
    this.passiveT = 0;
    this.particles = [];
    this.ability = { active: false, t: 0, cd: 0 };
    this.fairy = null;
    this.saveTimer = 0;

    this.dialog = new Dialog(uiRoot);
    this.hud = new Hud(uiRoot, {
      map: () => this.onAction('map'), journal: () => this.onAction('journal'), menu: () => this.onAction('escape'),
      eatBag: (i) => { if (this.mode === 'play' && !this.overlayOpen()) this.eatFromBag(i); },
      missions: () => { if (this.mode === 'play' && !this.overlayOpen()) this.journal.open('missioni'); },
      inventory: () => this.onAction('inventory'),
    });
    this.shop = new ShopOverlay(uiRoot, this);
    this.items = new ItemsOverlay(uiRoot, this);
    this.map = new MapOverlay(uiRoot, world, this);
    this.journal = new Journal(uiRoot, world, this);
    this.menu = new Menu(uiRoot, { onNew: () => this.onNewGame && this.onNewGame(), onSave: () => this.save() });
    this.fade = document.createElement('div');
    this.fade.className = 'fade';
    uiRoot.appendChild(this.fade);

    input.on((a) => this.onAction(a));
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.baseZoom = Math.max(2, Math.round(Math.min(this.canvas.width / (TILE * 24), this.canvas.height / (TILE * 14))));
    this.zoom = this.baseZoom;
    if (this.map.isOpen) { this.map.layout(); }
  }

  // ------------------------------------------------------------------ lifecycle
  startPlay(character, save, opts = {}) {
    this.character = character;
    this.arch = ARCHETYPES[character.archetype];
    this.sheet = buildCharacterSheet(character);
    this.discovered = new Set(save?.discovered || []);
    this.visited = new Set(save?.visited || []);
    this.coins = save?.coins ?? START_COINS;
    this.hunger = save?.hunger ?? 100;
    this.upgrades = (save?.upgrades || []).filter((id) => UPGRADES[id]);
    this.bagMax = BAG_MAX; this.packMax = PACK_START;
    for (const id of this.upgrades) UPGRADES[id].apply(this);
    this.bag = (save?.bag || []).filter((id) => FOODS[id]).slice(0, this.bagMax);
    this.pack = Object.fromEntries(Object.entries(save?.pack || {}).filter(([id, n]) => ITEMS[id] && n > 0));
    this.chests = save?.chests || {};
    this.mestiere = MESTIERI[save?.mestiere] ? save.mestiere : null;
    this.found = new Set(save?.found || []);
    this.seen = new Set(save?.seen || []);
    this.missions = save?.missions || {};
    this.trackedMission = save?.tracked || null;
    const w = this.world;
    // a house in a random village: new games, and saves from before v0.5
    this.homes = (save?.homes || []).filter((k) => w.home(k));
    let newHome = null;
    if (!this.homes.length && w.homes.length) { newHome = w.homes[Math.floor(Math.random() * w.homes.length)]; this.homes.push(newHome.home); }
    let pos;
    if (opts.at) {
      const c = w.city(opts.at) || w.village(opts.at), s = w.site(opts.at);
      pos = c ? c.spawn : s ? { x: s.entrance.x, y: s.entrance.y + 1 } : null;
    }
    // saves from before the island doubled in size store positions at the old scale
    const k = (save?.km || 0.8) / KM_PER_TILE;
    if (!pos && save && !w.isSolid(Math.round(save.x * k), Math.round(save.y * k))) pos = { x: Math.round(save.x * k), y: Math.round(save.y * k) };
    else if (!pos && save) pos = { x: Math.round(save.x * k), y: Math.round(save.y * k) };
    if (!pos) { const s = w.site('su_nuraxi'); pos = { x: s.entrance.x, y: s.entrance.y + 1 }; }
    pos = this.freeTileNear(pos.x, pos.y);
    this.setPlayerPos(pos.x, pos.y, save?.dir || 'down');
    if (opts.reveal) for (const s of w.sites) this.discovered.add(s.id);
    this.mode = 'play';
    this.hud.show(true);
    this.onArrive(true);
    this.save();
    if (!save && !opts.skipIntro) this.intro();
    else if (save && newHome) {
      const v = w.village(newHome.village);
      this.dialog.open([
        { title: 'Una lettera per te', text: `Gli anziani di ${v.name} ti hanno donato una casa! Dentro c'è una cassapanca dove lasciare quello che raccogli.` },
        { title: 'Novità', text: 'Nei paesi ora trovi la Casa dei Mestieri, dove scegliere un mestiere (alberi, rocce o animali), e l\'emporio, che compra tutto quello che raccogli. Premi I per lo zaino.' },
      ]);
    }
  }

  intro() {
    const n = this.character.name;
    this.dialog.open([
      { title: n, text: 'Ti svegli ai piedi di Su Nuraxi, la grande reggia di pietra di Barumini. Il vento porta odore di mirto e di elicriso.' },
      { title: n, text: `Le janas sussurrano che l'isola custodisce ${this.world.sites.length} luoghi antichi e magici. Trovali tutti e scrivili nel tuo diario.` },
      { title: 'Come si gioca', text: 'Frecce o WASD per camminare, Shift per correre. Avvicinati ai siti per scoprirli e premi E per osservarli o per parlare.' },
      { title: 'Come si gioca', text: `Premi Q per la tua abilità: ${this.arch.ability.name}. ${this.arch.ability.desc}` },
      { title: 'Come si gioca', text: 'Premi M (o l\'icona della mappa) per vedere tutta la Sardegna e viaggiare subito verso una città.' },
      { title: 'Fame e monete', text: 'Camminare mette fame: tieni d\'occhio la barra della sazietà. Nelle città ci sono panetterie, trattorie e pasticcerie dove comprare cibo tipico.' },
      { title: 'Fame e monete', text: 'Guadagni monete d\'oro scoprendo siti, visitando città e completando missioni. E un po\' arrivano sempre, strada facendo.' },
      { title: 'La tua casa', text: `Gli anziani di ${this.world.village(this.world.home(this.homes[0]).village).name} ti hanno donato una casa, con una cassapanca per i tuoi raccolti. La trovi sulla mappa: puoi tornarci quando vuoi.` },
      { title: 'Mestieri', text: 'In ogni paese c\'è una Casa dei Mestieri: scegli se esplorare gli alberi, le rocce o gli animali, e raccogli frutti, pietre e lana da vendere all\'emporio. Premi I per lo zaino.' },
      { title: 'Missioni', text: 'Chi ha un ! sopra la testa ha una missione per te. Proprio qui accanto c\'è un\'archeologa che ti aspetta. Ajò!' },
    ]);
  }

  freeTileNear(x, y) {
    const w = this.world;
    for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (!w.isSolid(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    }
    return { x, y };
  }

  setPlayerPos(x, y, dir = 'down') {
    const p = this.player;
    Object.assign(p, { x, y, px: x * TILE, py: y * TILE, dir, moving: false, t: 0, carry: 0, turnLock: 0 });
  }

  save() {
    if (this.mode !== 'play') return;
    const p = this.player;
    writeSave({
      character: this.character, x: p.x, y: p.y, dir: p.dir, discovered: [...this.discovered], visited: [...this.visited],
      coins: this.coins, hunger: Math.round(this.hunger * 10) / 10, bag: this.bag, missions: this.missions, tracked: this.trackedMission,
      km: KM_PER_TILE, pack: this.pack, chests: this.chests, homes: this.homes, mestiere: this.mestiere, upgrades: this.upgrades,
      found: [...this.found], seen: [...this.seen],
    });
    this.dirty = false;
  }

  // ------------------------------------------------------------------ input
  overlayOpen() { return this.dialog.isOpen || this.map.isOpen || this.journal.isOpen || this.menu.isOpen || this.shop.isOpen || this.items.isOpen || this.teleporting; }

  onAction(a) {
    if (this.mode !== 'play' || this.teleporting) return;
    if (this.dialog.isOpen) {
      if (a === 'interact' || a === 'escape') this.dialog.advance(a === 'escape');
      else if (a === 'dir:up' || a === 'dir:left') this.dialog.moveChoice(-1);
      else if (a === 'dir:down' || a === 'dir:right') this.dialog.moveChoice(1);
      return;
    }
    if (this.map.isOpen) { this.map.handle(a); return; }
    if (this.shop.isOpen) { this.shop.handle(a); return; }
    if (this.items.isOpen) { this.items.handle(a); return; }
    if (this.journal.isOpen) { this.journal.handle(a); return; }
    if (this.menu.isOpen) { if (a === 'escape') this.menu.close(); return; }
    switch (a) {
      case 'interact': this.interact(); break;
      case 'map': this.map.open(); break;
      case 'journal': this.journal.open(); break;
      case 'ability': this.useAbility(); break;
      case 'eat': this.eatFromBag(); break;
      case 'inventory': this.items.open('pack'); break;
      case 'escape': case 'help': this.menu.open(); break;
      default:
    }
  }

  facing() {
    const p = this.player, [dx, dy] = DV[p.dir];
    return [p.x + dx, p.y + dy];
  }

  targetAt(tx, ty) {
    const w = this.world;
    if (!w.inb(tx, ty)) return null;
    const at = (e) => (e.x === tx && e.y === ty) || (e.moving && e.toX === tx && e.toY === ty);
    const npc = w.npcs.find(at);
    if (npc) return { type: 'npc', npc };
    const animal = w.animals.find(at);
    if (animal) return { type: 'animal', a: animal };
    const i = w.idx(tx, ty);
    const sid = w.structAt[i];
    if (sid >= 0) {
      const s = w.structures[sid];
      if (s.site) return { type: 'site', site: w.site(s.site) };
      if (s.kind === 'shop') return { type: 'shop', s };
      return { type: s.kind, s };
    }
    const o = w.obj[i];
    if (o && TREE_YIELD[O_NAME[o]]) return { type: 'plant', o, i, x: tx, y: ty };
    if (o === O.BOULDER) return { type: 'rock', i, x: tx, y: ty };
    const t = w.tiles[i];
    if (t === T.CLIFF) return { type: 'rock', i, x: tx, y: ty, cliff: true };
    if (TILE_INFO[t].water) return { type: 'water', t };
    return null;
  }

  interact() {
    if (this.player.moving) return;
    const [tx, ty] = this.facing();
    const tg = this.targetAt(tx, ty);
    if (!tg) return;
    if (tg.type === 'npc') {
      tg.npc.dir = OPPOSITE[this.player.dir];
      this.talkTo(tg.npc);
    } else if (tg.type === 'site') {
      const s = tg.site;
      if (!this.discovered.has(s.id)) this.discover(s);
      const pages = s.lore.map((text, i) => ({ title: s.name, subtitle: i === 0 ? `${s.where} · ${s.era}` : '', text }));
      this.dialog.open([...pages, ...this.readMissionClues(s.id)]);
    } else if (tg.type === 'shop') {
      this.shop.open(tg.s);
    } else if (tg.type === 'house') {
      this.enterHouse(tg.s);
    } else if (tg.type === 'sign') {
      const v = this.world.village(tg.s.village);
      const pages = v.lore.map((text, i) => ({ title: v.name, subtitle: i === 0 ? (v.sardo !== v.name ? v.sardo : '') : '', text }));
      this.dialog.open([...pages, ...this.readMissionClues(v.id)]);
    } else if (tg.type === 'emporio') {
      this.items.open('emporio', tg.s);
    } else if (tg.type === 'mestieri') {
      this.mestieriHouse();
    } else if (tg.type === 'plant' || tg.type === 'rock' || tg.type === 'animal') {
      this.gather(tg);
    } else if (tg.type === 'fountain') {
      this.dialog.open([{ title: 'Funtana', text: 'Una fontana di pietra. Bevi un sorso d\'acqua fresca: ti senti rinvigorito.' }]);
      if (this.ability.cd > 0) this.ability.cd = Math.max(0, this.ability.cd - 5);
    } else if (tg.type === 'water') {
      const text = tg.t === T.RIVER ? 'Un fiume. Cerca un ponte per attraversarlo.'
        : tg.t === T.LAKE ? 'Le acque del lago sono calme e profonde.'
          : tg.t === T.MARSH ? 'Uno stagno salmastro. I fenicotteri ti osservano curiosi.'
            : 'Il mare brilla fino all\'orizzonte. Ti servirebbe una barca... un giorno, forse.';
      this.dialog.open([{ title: '', text }]);
    }
  }

  // ------------------------------------------------------------------ discovery & places
  onArrive(silent = false) {
    const w = this.world, p = this.player;
    const city = w.placeAt(p.x, p.y);
    const reg = w.regionAt(p.x, p.y);
    if ((city?.id || null) !== (this.lastCity || null)) {
      if (city && !silent) this.hud.banner(city.name, city.sardo !== city.name ? city.sardo : (reg || ''));
      if (city && !this.visited.has(city.id)) { this.visited.add(city.id); if (!silent) this.earn(COINS_NEW_TOWN); }
      this.lastCity = city?.id || null;
    } else if (!city && reg && reg !== this.lastRegion && !silent) {
      this.hud.banner(reg, 'regione storica', 2200);
    }
    this.lastRegion = reg;
    this.hud.setLocation(city ? city.name : (reg || 'Sardegna'), city ? reg : (reg ? 'regione storica' : ''));
    this.checkDiscovery();
    this.dirty = true;
  }

  discoveryRadius() { return this.arch.id === 'arciere' ? 7 : 4; }

  checkDiscovery() {
    const w = this.world, p = this.player, r = this.discoveryRadius();
    for (const s of w.sites) {
      if (this.discovered.has(s.id)) continue;
      const st = w.structures[s.struct];
      const dx = Math.max(st.x - p.x, 0, p.x - (st.x + st.w - 1));
      const dy = Math.max(st.y - p.y, 0, p.y - (st.y + st.h - 1));
      if (dx * dx + dy * dy <= r * r) this.discover(s);
    }
  }

  discover(s) {
    this.discovered.add(s.id);
    this.earn(COINS_DISCOVER);
    const st = this.world.structures[s.struct];
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 40;
      this.particles.push({ x: (st.x + st.w / 2) * TILE, y: (st.y + st.h / 2) * TILE - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 1.4, max: 1.4, c: k % 3 ? '#ffe27a' : '#ffffff', g: 30 });
    }
    const all = this.discovered.size === this.world.sites.length;
    this.hud.banner('✦ ' + s.name, all ? 'Hai scoperto tutti i siti della Sardegna!' : 'Nuova scoperta! Premi E davanti al sito per saperne di più.', 4200);
    this.save();
  }

  teleport(id) {
    const w = this.world;
    let c = w.city(id), spawn = c?.spawn;
    if (!c && id.startsWith('home:')) {
      const h = w.home(id.slice(5));
      if (!h || !this.homes.includes(h.home)) return;
      c = { name: `casa tua (${w.village(h.village).name})` };
      spawn = { x: h.x + (h.w >> 1), y: h.y + h.h };
    }
    if (!c || this.teleporting) return;
    this.teleporting = true;
    this.fade.textContent = `In viaggio verso ${c.name}...`;
    this.fade.classList.add('on');
    setTimeout(() => {
      const pos = this.freeTileNear(spawn.x, spawn.y);
      this.setPlayerPos(pos.x, pos.y, id.startsWith('home:') ? 'up' : 'down');
      this.lastCity = null;
      this.onArrive();
      this.save();
      if (this.starveLock) {
        this.starveLock = false;
        this.dialog.open([{ title: this.character.name, text: `Sei arrivato a ${c.name}, affamato. Cerca una bottega con l'insegna (pane, piatto, dolce o formaggio) e premi E davanti alla porta.` }]);
      }
      setTimeout(() => { this.fade.classList.remove('on'); this.teleporting = false; }, 250);
    }, 650);
  }

  // ------------------------------------------------------------------ abilities
  useAbility() {
    const ab = this.arch.ability, st = this.ability;
    if (st.active || st.cd > 0) return;
    if (ab.id === 'janas') {
      const t = this.nearestUndiscovered();
      if (!t) { this.dialog.open([{ title: 'Janas', text: 'Le janas ridono piano: hai già scoperto ogni luogo sacro dell\'isola.' }]); return; }
      this.janasTarget = t;
      this.fairy = { x: this.player.px + 8, y: this.player.py - 8 };
    }
    st.active = true;
    st.t = ab.duration;
    st.cd = ab.cooldown;
  }

  nearestUndiscovered() {
    const p = this.player;
    let best = null, bd = Infinity;
    for (const s of this.world.sites) {
      if (this.discovered.has(s.id)) continue;
      const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  updateAbility(dt) {
    const st = this.ability, ab = this.arch.ability, p = this.player;
    let msg = '';
    if (st.active) {
      st.t -= dt;
      if (ab.id === 'dash' && p.moving && Math.random() < 0.6) {
        this.particles.push({ x: p.px + 8 + (Math.random() - 0.5) * 8, y: p.py + 15, vx: (Math.random() - 0.5) * 10, vy: -8, life: 0.4, max: 0.4, c: '#d8c49a', g: 0 });
      }
      if (ab.id === 'janas' && this.janasTarget) {
        const s = this.janasTarget;
        const dx = s.x - p.x, dy = s.y - p.y;
        const km = Math.round(Math.hypot(dx, dy) * KM_PER_TILE);
        const oct = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
        msg = `La jana vola verso ${COMPASS[(oct + 8) % 8]} (~${km} km)`;
      }
      if (st.t <= 0) { st.active = false; this.janasTarget = null; this.fairy = null; }
    } else if (st.cd > 0) st.cd -= dt;
    const frac = st.active ? st.t / ab.duration : st.cd > 0 ? 1 - st.cd / ab.cooldown : 1;
    this.hud.setAbility(ab.name, Math.max(0, Math.min(1, frac)), st.active, msg);
  }

  // ------------------------------------------------------------------ update
  frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.render();
    if (this.map.isOpen) this.map.render(this.time);
    this.items.update(this.time);
    requestAnimationFrame((t) => this.frame(t));
  }

  update(dt) {
    this.dialog.update(dt);
    if (this.mode === 'play') {
      this.updatePlayer(dt);
      this.updateAbility(dt);
      this.updateNpcs(dt);
      this.updateHunger(dt);
      const ms = this.missionList();
      this.hud.setCount(this.discovered.size, this.world.sites.length, ms.filter((m) => m.state === 'done').length, ms.length);
      this.hud.setStats(this.coins, this.hunger, this.bag, this.bagMax, { n: this.packCount(), max: this.packMax, mestiere: this.mestiere });
      this.updateTracker(ms);
      this.updateHint();
      this.saveTimer += dt;
      if (this.saveTimer > 8 && this.dirty) { this.saveTimer = 0; this.save(); }
    }
    const eagle = this.mode === 'play' && this.ability.active && this.arch.ability.id === 'eagle';
    const target = eagle ? Math.max(1, Math.round(this.baseZoom / 2)) : this.baseZoom;
    this.zoom += (target - this.zoom) * Math.min(1, dt * 6);
    if (Math.abs(this.zoom - target) < 0.02) this.zoom = target;
    this.updateParticles(dt);
  }

  currentSpeed() {
    let v = this.ability.active && this.arch.ability.id === 'dash' ? DASH_SPEED : this.input.running() ? RUN_SPEED : WALK_SPEED;
    if (this.hunger <= 0) v *= 0.6;
    else if (this.hunger < 20) v *= 0.85;
    return v;
  }

  updatePlayer(dt) {
    const p = this.player, w = this.world;
    if (p.moving) {
      p.t += dt * p.speed;
      if (p.t >= 1) {
        p.carry = p.t - 1;
        p.x = p.toX; p.y = p.toY;
        p.moving = false; p.t = 0; p.parity ^= 1;
        p.chain = true;
        this.hunger = Math.max(0, this.hunger - (p.speed > WALK_SPEED ? HUNGER_PER_TILE_RUN : HUNGER_PER_TILE));
        this.onArrive();
      } else {
        p.px = (p.fromX + (p.toX - p.fromX) * p.t) * TILE;
        p.py = (p.fromY + (p.toY - p.fromY) * p.t) * TILE;
      }
    }
    if (p.moving) return;
    p.px = p.x * TILE; p.py = p.y * TILE;
    const d = this.overlayOpen() ? null : this.input.dir();
    if (!d) { p.chain = false; p.carry = 0; p.turnLock = 0; return; }
    if (p.turnLock > 0) { p.turnLock -= dt; if (d === p.dir) return; }
    if (d !== p.dir && !p.chain) { p.dir = d; p.turnLock = 0.09; return; }
    p.dir = d;
    const [dx, dy] = DV[d];
    const nx = p.x + dx, ny = p.y + dy;
    if (w.isSolid(nx, ny)) { p.chain = false; return; }
    if (this.hunger <= 0 && !w.placeAt(nx, ny)) {
      p.chain = false;
      if (w.placeAt(p.x, p.y) && this.time - (this.leaveWarnT || -9) > 4) {
        this.leaveWarnT = this.time;
        this.hud.banner('Troppa fame per partire', 'Prima mangia qualcosa in una bottega del paese.', 2500);
      }
      return;
    }
    Object.assign(p, { moving: true, fromX: p.x, fromY: p.y, toX: nx, toY: ny, t: Math.min(0.9, p.carry || 0), speed: this.currentSpeed() });
    p.carry = 0;
  }

  // People and animals near the player: turn, wander around their home, wild ones keep their distance.
  updateNpcs(dt) {
    const p = this.player, w = this.world, frozen = this.overlayOpen();
    const step = (e, list) => {
      if (Math.abs(e.x - p.x) > SIM_RADIUS || Math.abs(e.y - p.y) > SIM_RADIUS) return;
      if (e.moving) {
        e.t += dt * e.speed;
        if (e.t >= 1) {
          w.solid[w.idx(e.fromX, e.fromY)] = 0;
          e.x = e.toX; e.y = e.toY; e.moving = false; e.t = 0; e.steps++;
          e.px = e.x * TILE; e.py = e.y * TILE;
        } else {
          e.px = (e.fromX + (e.toX - e.fromX) * e.t) * TILE;
          e.py = (e.fromY + (e.toY - e.fromY) * e.t) * TILE;
        }
        return;
      }
      const dist = Math.abs(e.x - p.x) + Math.abs(e.y - p.y);
      if ((!e.kind || e.wild) && dist <= 1) return; // people stop to look at you; wild animals freeze if you come close slowly
      e.idle -= dt;
      if (e.idle > 0 || frozen) return;
      // wild animals run away only from a running traveller: walk slowly to observe them
      const flee = e.wild && dist < 6 && p.speed > WALK_SPEED * 1.1 && (p.moving || p.chain);
      e.idle = flee ? 0.15 + Math.random() * 0.4 : e.kind ? 1 + Math.random() * 4 : 1.5 + Math.random() * 4;
      if (!e.wander) { if (!e.kind && e.role !== 'pescatore' && Math.random() < 0.7) e.dir = ['down', 'left', 'right', 'up', 'down'][Math.floor(Math.random() * 5)]; return; }
      const dirs = ['up', 'down', 'left', 'right'].sort(() => Math.random() - 0.5);
      if (flee) dirs.sort((a, b) => (Math.abs(e.x + DV[b][0] - p.x) + Math.abs(e.y + DV[b][1] - p.y)) - (Math.abs(e.x + DV[a][0] - p.x) + Math.abs(e.y + DV[a][1] - p.y)));
      else if (Math.random() < 0.35) { if (!e.kind) e.dir = dirs[0]; return; } // a pause
      for (const d of dirs) {
        const nx = e.x + DV[d][0], ny = e.y + DV[d][1];
        if (!this.canStep(e, nx, ny, flee)) continue;
        w.solid[w.idx(nx, ny)] = 1;
        Object.assign(e, { moving: true, fromX: e.x, fromY: e.y, toX: nx, toY: ny, t: 0 });
        e.speed = e.kind ? ANIMAL_SPEED[e.kind] * (flee ? 1.4 : 1) : 2.2;
        if (!e.kind || d === 'left' || d === 'right') e.dir = d;
        return;
      }
    };
    for (const n of w.npcs) step(n);
    for (const a of w.animals) step(a);
  }

  canStep(e, nx, ny, flee) {
    const w = this.world, p = this.player;
    if (w.isSolid(nx, ny)) return false;
    if ((nx === p.x && ny === p.y) || (p.moving && nx === p.toX && ny === p.toY)) return false;
    const R = e.wander + (flee ? 4 : 0);
    if ((nx - e.home.x) ** 2 + (ny - e.home.y) ** 2 > R * R) return false;
    const i = w.idx(nx, ny), t = w.tiles[i];
    if (e.onPath && t !== T.PATH && t !== T.BRIDGE && t !== T.COBBLE) return false;
    if (ny > 0 && w.structAt[i - w.W] >= 0) return false; // never stand in front of a door
    if (e.kind && t === T.BRIDGE) return false;
    return true;
  }

  updateHint() {
    if (this.overlayOpen()) { this.hud.hint(''); return; }
    const [tx, ty] = this.facing();
    const tg = this.player.moving ? null : this.targetAt(tx, ty);
    let h = '';
    if (tg?.type === 'npc') h = 'E — Parla';
    else if (tg?.type === 'site') h = `E — Osserva: ${tg.site.name}`;
    else if (tg?.type === 'shop') h = `E — Entra: ${SHOP_TYPES[tg.s.shop].name} (${SHOP_TYPES[tg.s.shop].sub})`;
    else if (tg?.type === 'house') h = tg.s.home ? (this.homes.includes(tg.s.home) ? 'E — Entra in casa tua' : 'E — Casa libera') : 'E — Bussa';
    else if (tg?.type === 'fountain') h = 'E — Osserva';
    else if (tg?.type === 'sign') h = 'E — Leggi il cartello';
    else if (tg?.type === 'emporio') h = 'E — Entra: Emporio (compra di tutto)';
    else if (tg?.type === 'mestieri') h = 'E — Entra: Casa dei Mestieri';
    else if (tg?.type === 'animal') h = `E — ${this.mestiere === 'animali' && FAUNA[tg.a.kind].product ? 'Pastore' : 'Osserva'}: ${FAUNA[tg.a.kind].name}`;
    else if (tg?.type === 'plant' && this.mestiere === 'alberi') h = 'E — Raccogli';
    else if (tg?.type === 'rock' && this.mestiere === 'rocce') h = 'E — Cerca pietre';
    this.hud.hint(h);
  }

  updateParticles(dt) {
    const w = this.world;
    // magic glimmers over undiscovered sites near the camera
    if (this.mode === 'play') {
      const p = this.player;
      for (const s of w.sites) {
        if (Math.abs(s.x - p.x) > 30 || Math.abs(s.y - p.y) > 22) continue;
        const st = w.structures[s.struct];
        const undisc = !this.discovered.has(s.id);
        if (Math.random() < dt * (undisc ? 7 : 1.2)) {
          this.particles.push({
            x: (st.x + Math.random() * st.w) * TILE, y: (st.y + st.h) * TILE - Math.random() * (st.img.height * 0.8),
            vx: (Math.random() - 0.5) * 4, vy: -10 - Math.random() * 8, life: 1.6, max: 1.6,
            c: undisc ? (Math.random() < 0.5 ? '#ffe27a' : '#fff6c8') : '#ffffff', g: 0, star: Math.random() < 0.3,
          });
        }
      }
      // fairy (janas)
      if (this.fairy && this.janasTarget) {
        const s = this.janasTarget;
        const ang = Math.atan2(s.y - p.y, s.x - p.x);
        const tx = p.px + 8 + Math.cos(ang) * 26 + Math.sin(this.time * 3) * 4;
        const ty = p.py - 2 + Math.sin(ang) * 20 + Math.cos(this.time * 2.3) * 3;
        this.fairy.x += (tx - this.fairy.x) * Math.min(1, dt * 4);
        this.fairy.y += (ty - this.fairy.y) * Math.min(1, dt * 4);
        if (Math.random() < dt * 30) this.particles.push({ x: this.fairy.x, y: this.fairy.y, vx: (Math.random() - 0.5) * 6, vy: 4, life: 0.7, max: 0.7, c: Math.random() < 0.5 ? '#9ff4ff' : '#ffffff', g: 0 });
      }
    }
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < f.max);
    for (const q of this.particles) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; }
    this.particles = this.particles.filter((q) => q.life > 0);
    if (this.particles.length > 600) this.particles.splice(0, this.particles.length - 600);
  }

  // ------------------------------------------------------------------ render
  render() {
    const ctx = this.ctx, w = this.world, cv = this.canvas, p = this.player;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2a6ea6';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const z = this.zoom;
    const vw = cv.width / z, vh = cv.height / z;
    let cx, cy;
    if (this.mode === 'play') { cx = p.px + 8; cy = p.py + 4; }
    else {
      const u = this.time * 0.012;
      cx = (w.W * TILE) * (0.5 + Math.sin(u * Math.PI * 2) * 0.22);
      cy = (w.H * TILE) * (0.5 + Math.sin(u * Math.PI * 2 * 0.5 + 1) * 0.33);
    }
    let camX = Math.max(0, Math.min(w.W * TILE - vw, cx - vw / 2));
    let camY = Math.max(0, Math.min(w.H * TILE - vh, cy - vh / 2));
    camX = Math.round(camX * z) / z; camY = Math.round(camY * z) / z;
    this.camX = camX; this.camY = camY;
    ctx.setTransform(z, 0, 0, z, -camX * z, -camY * z);

    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(w.W - 1, Math.floor((camX + vw) / TILE)), ty1 = Math.min(w.H - 1, Math.floor((camY + vh) / TILE));
    const wf = Math.floor(this.time * 2.5) % WATER_FRAMES;

    for (let y = ty0; y <= ty1; y++) {
      for (let x = tx0; x <= tx1; x++) {
        const i = y * w.W + x;
        const art = this.tileArt[w.tiles[i]][this.variant[i]];
        ctx.drawImage(art.length > 1 ? art[(wf + ((x + y) & 1)) % art.length] : art[0], x * TILE, y * TILE);
        if (w.foam[i]) this.drawFoam(x, y, w.foam[i]);
      }
    }

    // y-sorted drawables
    const list = [];
    for (let y = Math.max(0, ty0 - 1); y <= Math.min(w.H - 1, ty1 + 2); y++) {
      for (let x = Math.max(0, tx0 - 1); x <= Math.min(w.W - 1, tx1 + 1); x++) {
        const o = w.obj[y * w.W + x];
        if (o) list.push({ k: 0, y: (y + 1) * TILE, x, ty: y, o });
      }
    }
    const vx0 = camX - 16, vx1 = camX + vw + 16, vy0 = camY - 16, vy1 = camY + vh + 120;
    for (const s of w.structures) {
      const bx = s.x * TILE, by = (s.y + s.h) * TILE;
      if (bx + s.img.width < vx0 || bx > vx1 || by < vy0 || by - s.img.height > vy1) continue;
      list.push({ k: 1, y: by, s });
    }
    for (const n of w.npcs) {
      if (n.px < vx0 || n.px > vx1 || n.py < vy0 || n.py > vy1) continue;
      list.push({ k: 2, y: n.py + TILE - 0.5, n });
    }
    for (const a of w.animals) {
      if (a.px < vx0 || a.px > vx1 || a.py < vy0 || a.py > vy1) continue;
      list.push({ k: 4, y: a.py + TILE - 0.6, a });
    }
    if (this.mode === 'play') list.push({ k: 3, y: p.py + TILE - 0.25 });
    list.sort((a, b) => a.y - b.y);

    for (const d of list) {
      if (d.k === 0) {
        const arts = this.objArt[d.o];
        let img, dx, dy;
        if (d.o === O.FLAMINGO) {
          img = arts[Math.floor(this.time * 0.8 + d.x * 0.37) % 2];
          dx = d.x * TILE + 2; dy = d.ty * TILE;
        } else {
          img = arts[this.variant[d.ty * w.W + d.x] % arts.length];
          dx = d.x * TILE + ((TILE - img.width) >> 1); dy = (d.ty + 1) * TILE - img.height;
        }
        ctx.drawImage(img, dx, dy);
      } else if (d.k === 1) {
        const s = d.s;
        ctx.drawImage(s.img, s.x * TILE + ((s.w * TILE - s.img.width) >> 1), (s.y + s.h) * TILE - s.img.height);
      } else if (d.k === 2) {
        const n = d.n, X = Math.round(n.px * z) / z, Y = Math.round(n.py * z) / z;
        const frame = n.moving && n.t < 0.5 ? 1 + (n.steps & 1) : 0;
        this.drawShadow(X + 8, Y + 15);
        ctx.drawImage(n.sheet, frame * FRAME_W, DIR_ROW[n.dir] * FRAME_H, FRAME_W, FRAME_H, X, Y - 8, FRAME_W, FRAME_H);
        if (this.mode === 'play') this.drawNpcMarker(n);
      } else if (d.k === 4) {
        const a = d.a, art = this.animalArt[a.kind];
        const grazing = !a.moving && !a.wild && Math.sin(this.time * 1.3 + a.seed) > 0.6;
        const img = art[a.dir === 'right' ? 1 : 0][a.moving ? Math.floor(a.t * 2) % 2 : grazing ? 1 : 0];
        ctx.drawImage(img, Math.round((a.px + ((TILE - img.width) >> 1)) * z) / z, Math.round((a.py + TILE - img.height + 1) * z) / z);
      } else {
        this.drawPlayer();
      }
    }

    // particles
    for (const q of this.particles) {
      const a = Math.max(0, Math.min(1, q.life / q.max));
      ctx.globalAlpha = a;
      ctx.fillStyle = q.c;
      const x = Math.round(q.x), y = Math.round(q.y);
      ctx.fillRect(x, y, 1, 1);
      if (q.star && a > 0.4) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); }
    }
    ctx.globalAlpha = 1;
    if (this.mode === 'play') {
      for (const key of this.homes) {
        const h = w.home(key);
        if (!h) continue;
        const x = (h.x + (h.w >> 1)) * TILE + 4, y = (h.y + h.h) * TILE - h.img.height - 12 + Math.round(Math.sin(this.time * 3) * 1.5);
        if (x < vx0 || x > vx1 || y < vy0 - 20 || y > vy1) continue;
        ctx.fillStyle = '#2b1d14'; ctx.fillRect(x - 1, y - 1, 10, 10);
        ctx.fillStyle = '#7cd07a'; ctx.fillRect(x, y, 8, 8);
        ctx.drawImage(icon('house'), x, y, 8, 8);
      }
      for (const f of this.floaters) {
        const k = 1 - f.t / f.max;
        ctx.globalAlpha = Math.min(1, k * 2);
        const y = f.y - (1 - k) * 18;
        ctx.drawImage(icon(f.icon), Math.round(f.x - 6), Math.round(y - 6), 12, 12);
        ctx.fillStyle = '#2b1d14'; ctx.fillRect(Math.round(f.x + 6), Math.round(y - 3), 9, 7);
        ctx.fillStyle = '#ffe27a'; ctx.font = '7px monospace'; ctx.textBaseline = 'top'; ctx.fillText('+1', Math.round(f.x + 7), Math.round(y - 3));
      }
      ctx.globalAlpha = 1;
    }
    if (this.fairy) {
      const f = this.fairy, x = Math.round(f.x), y = Math.round(f.y);
      ctx.fillStyle = 'rgba(160,240,255,0.35)';
      ctx.fillRect(x - 3, y - 1, 7, 3); ctx.fillRect(x - 1, y - 3, 3, 7);
      ctx.fillStyle = '#bff8ff'; ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
      const flap = Math.floor(this.time * 12) % 2;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(x - 3, y - 2 - flap, 2, 1); ctx.fillRect(x + 2, y - 2 - flap, 2, 1);
    }
  }

  drawNpcMarker(n) {
    if (!n.missions?.length) return;
    const st = this.npcMissionState(n);
    if (st !== 'give' && st !== 'turnin') return;
    const ctx = this.ctx;
    const x = n.px + 5, y = n.py - 19 + Math.round(Math.sin(this.time * 4) * 1.5);
    ctx.fillStyle = '#2b1d14'; ctx.fillRect(x, y, 7, 10); ctx.fillRect(x + 2, y + 10, 3, 1);
    ctx.fillStyle = st === 'give' ? '#f2c14e' : '#7fe8ff'; ctx.fillRect(x + 1, y + 1, 5, 8);
    ctx.fillStyle = '#2b1d14';
    if (st === 'give') { ctx.fillRect(x + 3, y + 2, 1, 4); ctx.fillRect(x + 3, y + 7, 1, 1); }
    else { ctx.fillRect(x + 2, y + 2, 3, 1); ctx.fillRect(x + 4, y + 3, 1, 2); ctx.fillRect(x + 3, y + 5, 1, 1); ctx.fillRect(x + 3, y + 7, 1, 1); }
  }

  // ------------------------------------------------------------------ money & food
  earn(n) {
    if (!n) return;
    this.coins += n;
    this.hud.coinPop(n);
    this.dirty = true;
  }

  spend(n) { this.coins = Math.max(0, this.coins - n); this.hud.coinPop(-n); this.dirty = true; }

  eat(id) {
    const f = FOODS[id];
    this.hunger = Math.min(100, this.hunger + f.food);
    if (this.hunger > 30) this.hungerWarn = 0;
    const p = this.player;
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({ x: p.px + 8, y: p.py - 2, vx: Math.cos(a) * 18, vy: Math.sin(a) * 18 - 14, life: 0.8, max: 0.8, c: k % 2 ? '#f2c14e' : '#ffffff', g: 30 });
    }
    this.dirty = true;
  }

  eatFromBag(i) {
    if (!this.bag.length) {
      const raw = Object.keys(this.pack).find((id) => ITEMS[id]?.food);
      if (raw && i === undefined) {
        if (this.eatItem(raw)) this.hud.banner(ITEMS[raw].name, `+${ITEMS[raw].food} sazietà (dallo zaino)`, 1800);
        else this.hud.banner('Sei già sazio!', '', 1500);
        return;
      }
      this.hud.banner('Bisaccia vuota', 'Compra cibo da portare nelle botteghe delle città e dei paesi.', 2200);
      return;
    }
    const k = i ?? 0;
    const id = this.bag[k];
    if (!id) return;
    if (this.hunger >= 99) { this.hud.banner('Sei già sazio!', '', 1500); return; }
    this.bag.splice(k, 1);
    this.eat(id);
    this.hud.banner(FOODS[id].name, `+${FOODS[id].food} sazietà`, 1800);
    this.save();
  }

  updateHunger(dt) {
    if (this.overlayOpen()) return;
    this.passiveT += dt;
    if (this.passiveT >= PASSIVE_COIN_EVERY) { this.passiveT = 0; this.earn(1); }
    this.hunger = Math.max(0, this.hunger - HUNGER_PER_SEC * dt);
    if (this.hunger <= 25 && !this.hungerWarn) {
      this.hungerWarn = 1;
      this.hud.banner('Hai fame!', 'Mangia qualcosa: in ogni città ci sono panetterie e trattorie (o premi F per la bisaccia).', 4000);
    } else if (this.hunger <= 8 && this.hungerWarn === 1) {
      this.hungerWarn = 2;
      this.hud.banner('Sei quasi sfinito...', 'Se la fame arriva a zero dovrai fermarti e raggiungere una città.', 4000);
    }
    if (this.hunger > 0 || this.player.moving || this.starveLock) return;
    const w = this.world, p = this.player;
    if (w.placeAt(p.x, p.y)) return; // in a town or village you can still drag yourself to a shop
    const raw = Object.keys(this.pack).find((id) => ITEMS[id]?.food);
    if (!this.bag.length && raw) {
      this.eatItem(raw);
      this.dialog.open([{ title: this.character.name, text: `Le forze ti abbandonano... nello zaino trovi ${ITEMS[raw].name}. Li mangi subito.` }]);
      return;
    }
    if (this.bag.length) {
      const id = this.bag.shift();
      this.eat(id);
      this.dialog.open([{ title: this.character.name, text: `Le forze ti abbandonano... per fortuna nella bisaccia c'è ${FOODS[id].name}. Lo mangi subito.` }]);
      return;
    }
    this.starveLock = true;
    this.dialog.open([
      { title: this.character.name, text: 'Sei sfinito dalla fame: le gambe non ti reggono più.' },
      { title: this.character.name, text: 'Non puoi proseguire così. Scegli una città dove andare a mangiare: il viaggio non costa nulla.' },
    ], () => this.map.open({ forced: true }));
  }

  // ------------------------------------------------------------------ missions
  giverLabel(m) {
    if (m.giver.town) { const c = this.world.city(m.giver.town); return `Abitante di ${c.name}`; }
    if (m.giver.village) { const c = this.world.village(m.giver.village); return `Abitante di ${c.name}`; }
    return `${m.giver.name} (${this.world.site(m.giver.site).name})`;
  }

  objective(m) {
    const st = this.missions[m.id];
    const k = m.steps.findIndex((_, i) => !st.steps[i]);
    if (k >= 0) {
      const step = m.steps[k];
      return step.village ? `Leggi il cartello di ${this.world.village(step.village).name}` : `Osserva (E): ${this.world.site(step.site).name}`;
    }
    return `Torna da: ${this.giverLabel(m)}`;
  }

  missionList() {
    return MISSIONS.map((m) => {
      const st = this.missions[m.id];
      let state = !st ? 'available' : st.state;
      if (state === 'available' && this.nextInChain(chainOf(m)) !== m.id) state = 'locked';
      return {
        id: m.id, title: m.title, reward: m.reward, outro: m.outro, state, giverLabel: this.giverLabel(m),
        objective: st && st.state === 'active' ? this.objective(m) : '',
        clues: st ? m.steps.filter((_, i) => st.steps[i]).map((x) => x.clue) : [],
      };
    });
  }

  // first mission of a giver's chain that is not done yet
  nextInChain(ids) {
    return ids?.find((id) => this.missions[id]?.state !== 'done') || null;
  }

  npcMissionState(n) {
    const id = this.nextInChain(n.missions);
    if (!id) return n.missions?.length ? 'done' : null;
    const st = this.missions[id];
    if (!st) return 'give';
    if (st.state === 'done') return 'done';
    return st.steps.every(Boolean) ? 'turnin' : 'active';
  }

  missionMarkers() {
    const out = [];
    for (const n of this.world.npcs) {
      const s = this.npcMissionState(n);
      if (s === 'give' || s === 'turnin') out.push({ x: n.x, y: n.y, type: s === 'give' ? 'give' : 'turnin' });
    }
    for (const m of MISSIONS) {
      const st = this.missions[m.id];
      if (!st || st.state !== 'active') continue;
      m.steps.forEach((step, i) => { if (!st.steps[i]) { const s = this.world.site(step.site) || this.world.village(step.village); out.push({ x: s.x, y: s.y, type: 'target' }); } });
    }
    return out;
  }

  updateTracker(list) {
    const active = list.filter((m) => m.state === 'active');
    if (!active.length) { this.hud.setMission(null); return; }
    const t = active.find((m) => m.id === this.trackedMission) || active[active.length - 1];
    this.hud.setMission(t.title, t.objective, active.length - 1);
  }

  talkTo(n) {
    const id = this.nextInChain(n.missions);
    const m = id ? mission(id) : null;
    const st = m ? this.missions[m.id] : null;
    const name = n.name;
    // hospitality: a starving, broke traveller always gets some bread
    if ((n.city || n.village) && this.hunger < 15 && this.coins < CHEAPEST_FOOD) {
      this.eat('carasau');
      this.dialog.open([{ title: name, text: 'Ma sei pallido come la luna! Tieni, un po\' di pane carasau. In Sardegna l\'ospite è sacro.' }]);
      return;
    }
    if (n.ambient) {
      const P = PEOPLE[n.role];
      if (!n.talk) { this.dialog.open([{ title: '', text: BUSY[Math.floor(Math.random() * BUSY.length)] }]); return; }
      this.dialog.open([{ title: P.name, text: P.lines[Math.floor(Math.random() * P.lines.length)] }]);
      return;
    }
    if (!m || (st && st.state === 'done')) {
      this.dialog.open(n.lines.map((text) => ({ title: name, text })));
      return;
    }
    if (!st) {
      const pages = [];
      if (n.city || n.village) pages.push({ title: name, text: n.lines[0] });
      pages.push(...m.intro.map((text) => ({ title: name, text })));
      pages.push({
        title: name, text: `Accetti la missione "${m.title}"?`, choices: ['Sì, parto!', 'Non ora'],
        onChoice: (i) => {
          if (i !== 0) return [{ title: name, text: 'Va bene. Se cambi idea, sono qui.' }];
          this.missions[m.id] = { state: 'active', steps: m.steps.map(() => false) };
          this.trackedMission = m.id;
          this.save();
          this.hud.banner('📜 Nuova missione', m.title, 3000);
          const where = m.steps.some((x) => x.village) ? 'davanti al cartello del paese' : 'davanti al sito';
          return [{ title: 'Missione: ' + m.title, text: `${this.objective(m)}. Premi E ${where} per leggere la nota della missione, poi torna qui. (Diario: J)` }];
        },
      });
      this.dialog.open(pages);
      return;
    }
    if (!st.steps.every(Boolean)) {
      this.dialog.open([{ title: name, text: `Allora? Ricorda: ${this.objective(m).toLowerCase()}. Ti aspetto qui.` }]);
      return;
    }
    const q = m.question;
    this.dialog.open([
      { title: name, text: 'Sei tornato! Vediamo cosa hai imparato...' },
      {
        title: name, text: q.q, choices: q.options,
        onChoice: (i) => {
          if (i !== q.answer) {
            return [{ title: name, text: 'Mmm... non è così. Rileggi la nota della missione nel Diario (J → Missioni) e poi riprova a parlarmi.' }];
          }
          st.state = 'done';
          this.earn(m.reward);
          this.save();
          this.hud.banner('✔ Missione completata', `${m.title} · +${m.reward} monete`, 3500);
          const pages = [{ title: name, text: m.outro }, { title: 'Missione completata!', text: `Ricompensa: ${m.reward} monete d'oro.` }];
          if (this.nextInChain(n.missions)) pages.push({ title: name, text: 'Ho un\'altra storia da raccontarti, quando vuoi. Parlami ancora!' });
          return pages;
        },
      },
    ]);
  }

  // placeId: a site (E on the monument) or a village (E on its sign)
  readMissionClues(placeId) {
    const pages = [];
    for (const m of MISSIONS) {
      const st = this.missions[m.id];
      if (!st || st.state !== 'active') continue;
      m.steps.forEach((step, i) => {
        if (stepPlace(step) !== placeId || st.steps[i]) return;
        st.steps[i] = true;
        this.trackedMission = m.id;
        pages.push({ title: '📜 ' + m.title, subtitle: 'Nota per la missione', text: step.clue });
      });
      if (pages.length && st.steps.every(Boolean)) {
        pages.push({ title: '📜 ' + m.title, text: `Hai tutto quello che serve. Torna da: ${this.giverLabel(m)}.` });
      }
    }
    if (pages.length) this.save();
    return pages;
  }

  // ------------------------------------------------------------------ houses, mestieri, gathering
  packCount() { return Object.values(this.pack).reduce((a, b) => a + b, 0); }

  packTake(id, n) { this.pack[id] = (this.pack[id] || 0) - n; if (this.pack[id] <= 0) delete this.pack[id]; this.dirty = true; }

  chest(key) { return (this.chests[key] ||= {}); }

  eatItem(id) {
    const it = ITEMS[id];
    if (!it?.food || !this.pack[id]) return false;
    if (this.hunger >= 99) return false;
    this.packTake(id, 1);
    this.hunger = Math.min(100, this.hunger + it.food);
    if (this.hunger > 30) this.hungerWarn = 0;
    return true;
  }

  rest() { this.ability.cd = 0; this.ability.active = false; this.janasTarget = null; this.fairy = null; this.save(); }

  enterHouse(h) {
    const w = this.world;
    if (!h.home) { this.dialog.open([{ title: '', text: (h.village ? FAMILY : HOUSE_LINES)[h.style % (h.village ? FAMILY.length : HOUSE_LINES.length)] }]); return; }
    if (this.homes.includes(h.home)) { this.items.open('home', h); return; }
    const v = w.village(h.village);
    this.dialog.open([
      { title: 'Casa libera', text: `Una casa di pietra con il camino e una cassapanca. Gli anziani di ${v.name} la vendono a chi vuole viverci.` },
      {
        title: 'Casa libera', text: `Vuoi comprarla per ${HOUSE_PRICE} monete? (Ne hai ${this.coins}.) Ogni casa ha la sua cassapanca, e sulla mappa puoi viaggiare verso le tue case.`,
        choices: ['Sì, la compro', 'No, grazie'],
        onChoice: (i) => {
          if (i !== 0) return [{ title: 'Casa libera', text: 'Sarà qui, se cambi idea.' }];
          if (this.coins < HOUSE_PRICE) return [{ title: 'Casa libera', text: `Ti mancano ${HOUSE_PRICE - this.coins} monete. Vendi i tuoi raccolti all'emporio!` }];
          this.spend(HOUSE_PRICE);
          this.homes.push(h.home);
          this.save();
          this.hud.banner('🏠 Casa nuova!', `Ora hai una casa a ${v.name}`, 3200);
          return [{ title: v.name, text: 'Le chiavi sono tue. Benvenuto a casa!' }];
        },
      },
    ]);
  }

  mestieriHouse() {
    const ids = Object.keys(MESTIERI), cur = this.mestiere && MESTIERI[this.mestiere];
    const title = 'Casa dei Mestieri';
    this.dialog.open([
      { title, subtitle: 'Sa domo de sos mestieres', text: 'Benvenuto! Qui ogni viaggiatore può imparare un mestiere per esplorare la Sardegna: gli alberi, le rocce o gli animali.' },
      ...(cur ? [{ title, text: `Ora fai il ${cur.name}. Puoi cambiare mestiere quando vuoi: lasci gli attrezzi e prendi i nuovi.` }] : []),
      {
        title, text: 'Quale mestiere scegli?',
        choices: [...ids.map((id) => `${MESTIERI[id].title} — ${MESTIERI[id].name}${id === this.mestiere ? ' (il tuo)' : ''}`), 'Nessuno, per ora'],
        onChoice: (i) => {
          if (i >= ids.length) return [{ title, text: 'Torna quando vuoi.' }];
          const id = ids[i], m = MESTIERI[id];
          if (id === this.mestiere) return [{ title, text: `Sei già ${m.name}. ${m.how}` }];
          const old = this.mestiere;
          this.mestiere = id;
          this.save();
          this.hud.banner(`Mestiere: ${m.name}`, m.desc, 3200);
          return [
            { title, text: `${old ? `Lasci ${MESTIERI[old].tools.map((t) => TOOLS[t].name.toLowerCase()).join(' e ')}. ` : ''}Ricevi: ${m.tools.map((t) => TOOLS[t].name.toLowerCase()).join(' e ')}.` },
            { title, text: m.how },
            { title, text: 'Quello che raccogli va nello zaino (I). Lo puoi vendere all\'emporio di un paese o lasciarlo nella cassapanca di casa tua.' },
          ];
        },
      },
    ]);
  }

  stoneAt(x, y) {
    const r = hash2(x, y, Math.floor(this.time / 60) + 7);
    for (const s of this.rareStones) if ((x - s.x) ** 2 + (y - s.y) ** 2 <= s.R * s.R && r < s.p) return s.item;
    if (hash2(x, y, Math.floor(this.time / 60) + 9) < QUARTZ_CHANCE) return 'quarzo';
    return REGION_STONE[this.world.regionAt(x, y)] || 'granito';
  }

  gather(tg) {
    const w = this.world;
    if (tg.type === 'animal') {
      const a = tg.a, f = FAUNA[a.kind];
      a.dir = this.player.x < a.x ? 'left' : 'right';
      const firstSeen = !this.seen.has(a.kind);
      if (firstSeen) this.seen.add(a.kind);
      if (f.product && this.mestiere === 'animali') {
        const pages = firstSeen ? [{ title: f.name, text: f.fact }] : [];
        if (this.harvest(`a${w.animals.indexOf(a)}`, f.product, a.px + 8, a.py, 'animali', a.kind === 'pecora' ? 'La lana deve ricrescere.' : 'Lasciala riposare un po\'.')) {
          if (pages.length) this.dialog.open(pages);
        }
        return;
      }
      const pages = [{ title: f.name, text: f.fact }];
      if (f.wild && this.mestiere === 'animali' && firstSeen) {
        this.earn(COINS_NEW_SPECIES);
        pages.push({ title: 'Taccuino del pastore', text: `Nuova specie annotata nel diario! +${COINS_NEW_SPECIES} monete.` });
      } else if (f.product && this.mestiere !== 'animali') {
        pages.push({ title: '', text: `Con il mestiere di Pastore potresti raccogliere: ${ITEMS[f.product].name.toLowerCase()}. Cerca la Casa dei Mestieri in un paese.` });
      }
      this.dialog.open(pages);
      this.save();
      return;
    }
    if (tg.type === 'plant') {
      const name = ['', 'leccio', 'pino', 'sughera', 'cespuglio di macchia', '', 'palma nana', '', 'olivo', 'fico d\'India'][tg.o];
      const item = TREE_YIELD[O_NAME[tg.o]](hash2(tg.x, tg.y, 99));
      if (this.mestiere !== 'alberi') {
        this.dialog.open([{ title: '', text: `Un ${name}. Con il mestiere di Raccoglitore potresti raccogliere: ${ITEMS[item].name.toLowerCase()}.` }]);
        return;
      }
      this.harvest(`o${tg.i}`, item, tg.x * TILE + 8, tg.y * TILE - 6, 'alberi', `Su questo ${name} non c'è più niente da raccogliere, per ora.`);
      return;
    }
    if (tg.type === 'rock') {
      if (this.mestiere !== 'rocce') {
        this.dialog.open([{ title: '', text: `${tg.cliff ? 'Una parete di roccia' : 'Un masso'}. Con il mestiere di Cercatore di pietre potresti staccarne qualche pezzo.` }]);
        return;
      }
      this.harvest(`o${tg.i}`, this.stoneAt(tg.x, tg.y), tg.x * TILE + 8, tg.y * TILE - 2, 'rocce', 'Qui hai già cercato. Prova un altro masso.');
    }
  }

  // returns true if something was gathered
  harvest(key, item, x, y, kind, notReady) {
    const ready = this.harvested.get(key) || 0;
    if (this.time < ready) { this.hud.banner('Non ancora', notReady, 1800); return false; }
    if (this.packCount() >= this.packMax) { this.hud.banner('Zaino pieno!', 'Vendi all\'emporio di un paese o lascia tutto nella cassapanca di casa.', 3000); return false; }
    this.harvested.set(key, this.time + REGROW[kind] * (0.8 + Math.random() * 0.4));
    this.pack[item] = (this.pack[item] || 0) + 1;
    this.floaters.push({ icon: ITEMS[item].icon, x, y, t: 0, max: 1.1 });
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({ x, y, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16 - 12, life: 0.6, max: 0.6, c: k % 2 ? '#fff6c8' : '#9fe07a', g: 30 });
    }
    if (!this.found.has(item)) {
      this.found.add(item);
      this.dialog.open([{ title: '✦ ' + ITEMS[item].name, subtitle: 'Nuovo raccolto', text: ITEMS[item].desc }]);
    }
    this.dirty = true;
    return true;
  }

  drawShadow(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(20,30,10,0.28)';
    ctx.fillRect(x - 5, y - 1, 10, 2);
    ctx.fillRect(x - 4, y - 2, 8, 4);
  }

  drawPlayer() {
    const ctx = this.ctx, p = this.player, z = this.zoom, w = this.world;
    const X = Math.round(p.px * z) / z, Y = Math.round(p.py * z) / z;
    const walkPart = p.speed > WALK_SPEED ? 0.7 : 0.5;
    const frame = p.moving && p.t < walkPart ? 1 + p.parity : 0;
    this.drawShadow(X + 8, Y + 15);
    ctx.drawImage(this.sheet, frame * FRAME_W, DIR_ROW[p.dir] * FRAME_H, FRAME_W, FRAME_H, X, Y - 8, FRAME_W, FRAME_H);
    // tall grass hides the feet
    const fx = Math.round(p.px / TILE), fy = Math.round(p.py / TILE);
    if (w.tileAt(fx, fy) === T.TALLGRASS) {
      const art = this.tileArt[T.TALLGRASS][this.variant[w.idx(fx, fy)]][0];
      ctx.drawImage(art, 0, 10, 16, 6, fx * TILE, fy * TILE + 10, 16, 6);
    }
  }

  drawFoam(x, y, m) {
    const ctx = this.ctx, X = x * TILE, Y = y * TILE;
    const a = 0.4 + 0.25 * Math.sin(this.time * 2 + x * 0.9 + y * 0.6);
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    if (m & 1) ctx.fillRect(X, Y, 16, 1);
    if (m & 2) ctx.fillRect(X + 15, Y, 1, 16);
    if (m & 4) ctx.fillRect(X, Y + 15, 16, 1);
    if (m & 8) ctx.fillRect(X, Y, 1, 16);
    ctx.fillStyle = `rgba(255,255,255,${(a * 0.6).toFixed(2)})`;
    const o = Math.floor(this.time * 3 + x * 3 + y * 5) % 13;
    if (m & 1) ctx.fillRect(X + o, Y + 2, 3, 1);
    if (m & 4) ctx.fillRect(X + o, Y + 13, 3, 1);
    if (m & 2) ctx.fillRect(X + 13, Y + o, 1, 3);
    if (m & 8) ctx.fillRect(X + 2, Y + o, 1, 3);
  }
}
