// Boot: generate the island, build assets, then title -> creator -> game.
import { generateWorld } from './world/worldgen.js';
import { Game } from './game/game.js';
import { Input } from './game/input.js';
import { TitleScreen, CreatorScreen } from './ui/screens.js';
import { loadSave, clearSave } from './save.js';
import { defaultCharacter } from './data/archetypes.js';

const params = new URLSearchParams(location.search);
const loading = document.getElementById('loading');

function showError(msg) {
  document.title = 'ERRORE: ' + msg;
  if (loading) loading.querySelector('.ld-text').textContent = 'Errore: ' + msg;
}
window.addEventListener('error', (e) => showError(e.message));
window.addEventListener('unhandledrejection', (e) => showError(String(e.reason)));

async function boot() {
  await new Promise((r) => setTimeout(r, 30)); // let the loading screen paint
  const world = generateWorld();
  if (world.log.length) console.info('[worldgen]', world.log.join(' | '));
  console.info(`[worldgen] ${world.W}x${world.H} tiles in ${world.genMs} ms`);

  const ui = document.getElementById('ui');
  const input = new Input();
  const game = new Game(document.getElementById('game'), ui, world, input);
  window.__game = game;
  game.onNewGame = () => { clearSave(); location.href = location.pathname; };
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) input.attachTouch(ui);
  loading.remove();

  const save = loadSave();
  const opts = { at: params.get('at'), reveal: params.has('reveal') };
  const play = (cfg, data, extra = {}) => { document.body.classList.add('playing'); game.startPlay(cfg, data, { ...opts, ...extra }); };

  if (params.has('quick')) {
    play(save?.character || defaultCharacter(), params.has('fresh') ? null : save, { skipIntro: !params.has('intro') });
    const ov = params.get('ui'); // debug: open an overlay directly (map | journal | menu)
    if (ov) setTimeout(() => game.onAction({ map: 'map', journal: 'journal', menu: 'escape' }[ov]), 300);
    return;
  }
  if (params.has('creator')) { new CreatorScreen(ui, { onDone: (cfg) => play(cfg, null) }); return; }
  new TitleScreen(ui, {
    hasSave: !!save,
    onContinue: () => play(save.character, save),
    onNew: () => { clearSave(); new CreatorScreen(ui, { initial: save?.character, onDone: (cfg) => play(cfg, null) }); },
  });
}

boot().catch((e) => { console.error(e); showError(e.message); });
