// Usage (server on :8765 first): node tools/playtest3.mjs -> tests v0.5: mestieri, gathering, emporio, home chest,
// buying a house, roaming animals, village-sign missions, save migration. Screenshots in tools/out/
import { spawn } from 'child_process';
import fs from 'fs';
const port = 9335;
const chrome = spawn('google-chrome-stable', ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`,
  '--user-data-dir=/tmp/sardigna-chrome-cdp3', '--window-size=1200,760', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
for (let k = 0; k < 40 && !ws; k++) {
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = list.find((t) => t.type === 'page'); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch {}
  await sleep(250);
}
await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('ws error')); setTimeout(() => j(new Error('ws timeout')), 8000); });
let errors = 0;
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') { errors++; console.log('EXCEPTION', d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.result?.exceptionDetails) { errors++; console.log('EVAL ERR', expr.slice(0, 80), r.result.exceptionDetails.exception?.description); } return r.result?.result?.value; };
const VK = { ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, KeyE: 69, Escape: 27, KeyF: 70, KeyM: 77, Enter: 13, KeyI: 73, KeyJ: 74 };
const KN = { KeyE: 'e', KeyF: 'f', KeyM: 'm', KeyI: 'i', KeyJ: 'j' };
const tap = async (code, wait = 150) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: KN[code] || code, windowsVirtualKeyCode: VK[code] }); await sleep(50); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: KN[code] || code, windowsVirtualKeyCode: VK[code] }); await sleep(wait); };
const shot = async (name) => { fs.mkdirSync('tools/out', { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/out/${name}.png`, Buffer.from(r.result.data, 'base64')); };
const readDialog = async (max = 20) => { const texts = []; for (let k = 0; k < max; k++) { if (!(await ev('__game.dialog.isOpen'))) break; await sleep(350); texts.push(await ev('document.querySelector(".dlg-text").textContent')); if (await ev('!!__game.dialog.page.choices')) return { texts, choices: true }; await tap('KeyE'); } return { texts, choices: false }; };
const G = (e) => ev('__game.' + e);
const J = async (e) => JSON.parse(await ev(`JSON.stringify(${e})`));
const check = (name, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!ok) errors++; };
// stand on (x, y) facing dir; the world tile in front is the target
const standAt = async (x, y, dir) => { await ev(`__game.setPlayerPos(${x}, ${y}, '${dir}')`); await sleep(150); };

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Page.navigate', { url: 'http://localhost:8765/?quick=1&fresh=1&at=aritzo' });
await sleep(3500);
console.log('world', await G('world.W'), 'x', await G('world.H'), '| homes', await G('homes.length'), '| animals', await G('world.animals.length'));
check('player has a home', (await G('homes.length')) === 1);

// 1) Casa dei Mestieri -> Raccoglitore
const mest = await J('__game.world.structures.find(s=>s.kind==="mestieri"&&s.village==="aritzo")');
await standAt(mest.x + 1, mest.y + 2, 'up');
await tap('KeyE'); let d = await readDialog();
check('mestieri offers choices', d.choices, d.texts[d.texts.length - 1]);
await shot('v1_mestieri');
await tap('KeyE'); d = await readDialog(); // first choice = alberi
check('mestiere = alberi', (await G('mestiere')) === 'alberi', d.texts.join(' / ').slice(0, 120));

// 2) harvest a tree near Aritzo
const tree = await J(`(() => { const w = __game.world, v = w.village('aritzo'); for (let r = 2; r < 60; r++) for (let y = v.y - r; y <= v.y + r; y++) for (let x = v.x - r; x <= v.x + r; x++) {
  const o = w.obj[w.idx(x, y)]; if (o && [1,2,3,4,6,8,9].includes(o) && !w.isSolid(x, y + 1)) return { x, y, o }; } })()`);
await standAt(tree.x, tree.y + 1, 'up');
await tap('KeyE', 300); d = await readDialog();
const pack1 = await J('__game.pack');
check('harvested from tree', Object.keys(pack1).length === 1, JSON.stringify(pack1) + ' first-time dialog: ' + (d.texts[0] || '').slice(0, 50));
await tap('KeyE', 300);
check('tree not ready again', (await G('packCount()')) === 1);
await shot('v2_harvest');

// 3) switch to Pastore and shear a sheep
await standAt(mest.x + 1, mest.y + 2, 'up');
await tap('KeyE'); d = await readDialog(); await tap('ArrowDown'); await tap('ArrowDown'); await tap('KeyE'); d = await readDialog();
check('mestiere = animali', (await G('mestiere')) === 'animali');
const sheepI = await ev('__game.world.animals.findIndex(a=>a.kind==="pecora")');
const sheep = await J(`__game.world.animals[${sheepI}]`);
await ev(`(() => { const a = __game.world.animals[${sheepI}], w = __game.world; a.wander = 0; a.moving = false; for (const [dx, dy, dir] of [[0,1,'up'],[0,-1,'down'],[1,0,'left'],[-1,0,'right']]) { if (!w.isSolid(a.x+dx, a.y+dy)) { __game.setPlayerPos(a.x+dx, a.y+dy, dir); return; } } })()`);
await sleep(200);
await tap('KeyE', 300); d = await readDialog();
check('got wool', (await G('pack.lana')) === 1, d.texts[0]?.slice(0, 60));
await shot('v3_sheep');

// 4) observe a wild animal as Pastore: coins for a new species
const coins0 = await G('coins');
const wildI = await ev('__game.world.animals.findIndex(a=>a.wild)');
await ev(`(() => { const a = __game.world.animals[${wildI}], w = __game.world; a.wild = false; a.wander = 0; for (const [dx, dy, dir] of [[0,1,'up'],[0,-1,'down'],[1,0,'left'],[-1,0,'right']]) { if (!w.isSolid(a.x+dx, a.y+dy)) { __game.setPlayerPos(a.x+dx, a.y+dy, dir); return; } } })()`);
await sleep(200);
await tap('KeyE'); d = await readDialog();
check('wild species observed', (await G('seen.size')) >= 2 && (await G('coins')) > coins0, `${d.texts.join(' / ').slice(0, 120)}`);

// 5) rocks as Cercatore
await standAt(mest.x + 1, mest.y + 2, 'up');
await tap('KeyE'); d = await readDialog(); await tap('ArrowDown'); await tap('KeyE'); d = await readDialog();
const rock = await J(`(() => { const w = __game.world, v = w.village('aritzo'); for (let r = 2; r < 60; r++) for (let y = v.y - r; y <= v.y + r; y++) for (let x = v.x - r; x <= v.x + r; x++) {
  if ((w.obj[w.idx(x, y)] === 5 || w.tiles[w.idx(x, y)] === 9) && !w.isSolid(x, y + 1)) return { x, y }; } })()`);
await standAt(rock.x, rock.y + 1, 'up');
await tap('KeyE', 300); d = await readDialog();
check('got a stone', (await G('packCount()')) === 3, JSON.stringify(await J('__game.pack')));

// 6) emporio: sell everything
const emp = await J('__game.world.structures.find(s=>s.kind==="emporio"&&s.village==="aritzo")');
await standAt(emp.x + 1, emp.y + 2, 'up');
await tap('KeyE', 300);
check('emporio open', await G('items.isOpen'));
await shot('v4_emporio');
const c1 = await G('coins');
await tap('KeyE', 300); // sell one of the first row
check('sold one', (await G('coins')) > c1 && (await G('packCount()')) === 2, `coins ${c1} -> ${await G('coins')}`);
await tap('Escape');

// 7) home: deposit, then the zaino overlay
const home = await J('__game.world.home(__game.homes[0])');
await ev(`__game.teleport('home:${home.home}')`); await sleep(1500);
check('teleported home', Math.abs((await G('player.x')) - home.x) < 4, `${await G('player.x')},${await G('player.y')} vs ${home.x},${home.y}`);
await standAt(home.x + (home.w >> 1), home.y + home.h, 'up');
await tap('KeyE', 400);
check('home open', (await G('items.isOpen')) && (await G('items.mode')) === 'home');
await shot('v5_home');
await ev('document.querySelector(".items [data-act=depositAll]").click()'); await sleep(200);
check('chest has the goods', (await G('packCount()')) === 0 && Object.keys(await J(`__game.chest("${home.home}")`)).length === 2);
await tap('Escape');
await tap('KeyI', 300); check('zaino overlay (I)', (await G('items.mode')) === 'pack'); await shot('v6_zaino'); await tap('KeyI');

// 8) buy another house
const other = await J(`__game.world.homes.find(h => !__game.homes.includes(h.home))`);
await ev('__game.coins = 400');
await standAt(other.x + (other.w >> 1), other.y + other.h, 'up');
await tap('KeyE'); d = await readDialog(); await sleep(2500); await tap('KeyE'); d = await readDialog();
check('bought a house', (await G('homes.length')) === 2 && (await G('coins')) === 100, d.texts[0]);

// 9) map shows homes as destinations
await tap('KeyM', 400);
const dests = await ev('__game.map.cities.filter(c=>c.home).length');
check('map lists 2 homes', dests === 2);
await shot('v7_map');
await tap('Escape');

// 10) village-sign mission: Teulada giver 'torri' / steps on village signs
const torri = await J(`(() => { const n = __game.world.npcs.find(n => n.missions?.includes('torri')); return n && { x: n.x, y: n.y }; })()`);
check('village giver exists (Teulada)', !!torri);
await standAt(torri.x, torri.y + 1, 'up');
await tap('KeyE'); d = await readDialog(); await sleep(2500); await tap('KeyE'); d = await readDialog();
check('village giver: mission accepted', (await G('missions.torri?.state')) === 'active', await ev('document.querySelector(".ms-obj").textContent'));
// a step read on a village sign (Orani, for 'nivola')
await ev(`__game.missions.nivola = { state: 'active', steps: [false] }`);
check('objective names the sign', (await G('objective(__game.missionList && { id: "nivola", steps: [{ village: "orani" }] })')) === 'Leggi il cartello di Orani');
const sign = await J(`__game.world.structures.find(s => s.kind === 'sign' && s.village === 'orani')`);
await standAt(sign.x, sign.y + 1, 'up');
check('hint on the sign', (await ev('document.querySelector(".hud-hint").textContent')) === 'E — Leggi il cartello');
await tap('KeyE'); d = await readDialog();
check('clue read on the village sign', (await G('missions.nivola.steps[0]')) === true, d.texts.slice(-2).join(' / ').slice(0, 120));

// 11) people and animals move
await ev(`__game.teleport('cagliari')`); await sleep(1500);
const nearBefore = await J('__game.world.npcs.filter(n => n.ambient && Math.abs(n.x-__game.player.x)<30 && Math.abs(n.y-__game.player.y)<30).map(n => n.x + "," + n.y)');
await sleep(6000);
const nearAfter = await J('__game.world.npcs.filter(n => n.ambient && Math.abs(n.x-__game.player.x)<30 && Math.abs(n.y-__game.player.y)<30).map(n => n.x + "," + n.y)');
const moved = nearBefore.filter((p, i) => p !== nearAfter[i]).length;
check('ambient people move', moved > 0, `${moved}/${nearBefore.length} moved`);
await shot('v8_cagliari');

// 12) journal Natura tab
await tap('KeyJ', 300); await tap('ArrowRight'); await tap('ArrowRight', 300);
check('journal natura', (await G('journal.tab')) === 'natura'); await shot('v9_natura'); await tap('Escape');

// 13) save migration: an old save at the 0.8 km scale is scaled up
await ev(`localStorage.setItem('sardigna.save.v1', JSON.stringify({ v: 1, character: __game.character, x: 100, y: 150, dir: 'down', discovered: [], visited: [], coins: 20, hunger: 80, bag: [], missions: {} }))`);
await send('Page.navigate', { url: 'http://localhost:8765/?quick=1' });
await sleep(3500);
check('old save migrated', Math.abs((await G('player.x')) - 200) < 12 && Math.abs((await G('player.y')) - 300) < 12 && (await G('homes.length')) === 1, `${await G('player.x')},${await G('player.y')}`);
d = await readDialog(); console.log('migration dialog:', d.texts[0]?.slice(0, 80));
await shot('v10_migrated');

console.log(errors ? `\n${errors} problem(s)` : '\nall good');
chrome.kill(); process.exit(errors ? 1 : 0);
