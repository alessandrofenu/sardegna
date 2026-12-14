// Usage (server on :8765 first): node tools/playtest2.mjs -> tests missions, shops, hunger; screenshots in tools/out/
import { spawn } from 'child_process';
import fs from 'fs';
const port = 9334;
const chrome = spawn('google-chrome-stable', ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`,
  '--user-data-dir=/tmp/sardigna-chrome-cdp2', '--window-size=1200,760', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
for (let k = 0; k < 40 && !ws; k++) {
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = list.find((t) => t.type === 'page'); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch {}
  await sleep(250);
}
console.log('connecting', !!ws); await new Promise((r, j) => { ws.onopen = r; ws.onerror = (e) => j(new Error('ws error')); setTimeout(() => j(new Error('ws timeout')), 8000); });
console.log('connected');
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.result?.exceptionDetails) console.log('EVAL ERR', expr, r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
const VK = { ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, KeyE: 69, Escape: 27, KeyF: 70, KeyM: 77, Enter: 13 };
const KN = { KeyE: 'e', KeyF: 'f', KeyM: 'm' };
const tap = async (code, wait = 150) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: KN[code] || code, windowsVirtualKeyCode: VK[code] }); await sleep(50); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: KN[code] || code, windowsVirtualKeyCode: VK[code] }); await sleep(wait); };
const shot = async (name) => { fs.mkdirSync('tools/out', { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/out/${name}.png`, Buffer.from(r.result.data, 'base64')); };
// press E until the dialog closes or shows choices
const readDialog = async (max = 20) => { const texts = []; for (let k = 0; k < max; k++) { if (!(await ev('__game.dialog.isOpen'))) break; await sleep(400); const t = await ev('document.querySelector(".dlg-text").textContent'); texts.push(t); if (await ev('!!__game.dialog.page.choices')) return { texts, choices: true }; await tap('KeyE'); } return { texts, choices: false }; };
const G = (e) => ev('__game.' + e);

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Page.navigate', { url: 'http://localhost:8765/?quick=1&fresh=1' });
await sleep(2500);
console.log('coins', await G('coins'), 'hunger', await G('hunger'), 'missions', await G('missionList().length'));
// 1) mission giver next to Su Nuraxi
const npc = JSON.parse(await ev('JSON.stringify(__game.world.npcs.find(n=>n.missions?.[0]==="reggia_sepolta"), ["x","y","name"])'));
console.log('archeologa at', npc);
await ev(`__game.setPlayerPos(${npc.x}, ${npc.y + 1}, 'up')`); await sleep(200);
await shot('m1_giver');
await tap('KeyE'); let d = await readDialog();
console.log('offer reached choices:', d.choices, '| first:', d.texts[0]?.slice(0, 50));
await tap('KeyE'); // accept (first choice)
d = await readDialog(); console.log('after accept:', d.texts.join(' / ').slice(0, 140));
console.log('state', JSON.stringify(await G('missions')), 'tracker', await ev('document.querySelector(".ms-obj").textContent'));
// 2) read the site
const ent = JSON.parse(await ev('JSON.stringify(__game.world.site("su_nuraxi").entrance)'));
await ev(`__game.setPlayerPos(${ent.x}, ${ent.y}, 'up')`); await sleep(200);
await tap('KeyE'); d = await readDialog(); console.log('site pages:', d.texts.length, '| last:', d.texts[d.texts.length - 1]?.slice(0, 80));
// 3) back to giver: answer wrong, then right
await ev(`__game.setPlayerPos(${npc.x}, ${npc.y + 1}, 'up')`); await sleep(200);
await tap('KeyE'); d = await readDialog(); console.log('quiz choices:', d.choices);
await shot('m2_quiz');
await tap('KeyE'); d = await readDialog(); console.log('wrong answer ->', d.texts[0]?.slice(0, 50), '| state', await G('missions.reggia_sepolta.state'));
const coinsBefore = await G('coins');
await tap('KeyE'); d = await readDialog(); await tap('ArrowDown'); await sleep(100); await shot('m3_choice'); await tap('KeyE'); d = await readDialog();
console.log('right answer ->', d.texts[0]?.slice(0, 60), '| state', await G('missions.reggia_sepolta.state'), '| coins', coinsBefore, '->', await G('coins'));
// 4) shop: teleport to Nuoro, stand in front of the bakery door
await ev('__game.teleport("nuoro")'); await sleep(1500);
const shop = JSON.parse(await ev('JSON.stringify(__game.world.structures.find(s=>s.kind==="shop"&&s.city==="nuoro"&&s.shop==="pasticceria"), ["x","y","w","h","shop"])'));
await ev(`__game.setPlayerPos(${shop.x + 1}, ${shop.y + 2}, 'up')`); await ev('__game.hunger = 40'); await sleep(300);
await shot('s1_door');
await tap('KeyE'); console.log('shop open', await G('shop.isOpen'), 'items', await ev('__game.shop.items.join(",")'));
await tap('KeyE', 300); console.log('after eat: hunger', Math.round(await G('hunger')), 'coins', await G('coins'));
await tap('ArrowDown'); await tap('KeyF', 300); console.log('bag', await ev('JSON.stringify(__game.bag)'));
await shot('s2_shop');
await tap('Escape'); console.log('shop closed', !(await G('shop.isOpen')));
// 5) starvation outside a town -> forced map, cannot close, travel
await ev('__game.bag = []');
const s2 = JSON.parse(await ev('JSON.stringify(__game.world.site("losa").entrance)'));
await ev(`__game.setPlayerPos(${s2.x}, ${s2.y + 1}, 'down')`); await ev('__game.hunger = 0.01'); await sleep(1200);
d = await readDialog(); console.log('starving dialog:', d.texts[0]?.slice(0, 50));
await sleep(300); console.log('forced map open', await G('map.isOpen'), 'forced', await G('map.forced'));
await tap('Escape'); await tap('KeyM'); console.log('still open after Esc/M', await G('map.isOpen'));
await shot('h1_forced_map');
await tap('KeyE', 1800); console.log('after travel: city', await G('lastCity'), 'map open', await G('map.isOpen'));
d = await readDialog(); console.log('arrival:', d.texts[0]?.slice(0, 60));
await shot('h2_arrival');
// can't leave town while starving
const p0 = await ev('JSON.stringify([__game.player.x,__game.player.y])');
console.log('saved', await ev('JSON.parse(localStorage.getItem("sardigna.save.v1")).coins'), 'coins in save');
chrome.kill(); process.exit(0);
