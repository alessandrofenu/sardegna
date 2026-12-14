// Usage (server on :8765 first): node tools/playtest.mjs  -> screenshots in tools/out/
// Drive the game through the Chrome DevTools Protocol: hold keys, read state, take screenshots.
import { spawn } from 'child_process';
import fs from 'fs';
const port = 9333;
const chrome = spawn('google-chrome-stable', ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`,
  '--user-data-dir=/tmp/sardigna-chrome-cdp', '--window-size=1100,700', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
async function connect() {
  for (let k = 0; k < 40; k++) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const page = list.find((t) => t.type === 'page'); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; } } catch {}
    await sleep(250);
  }
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', JSON.stringify(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') console.log('CONSOLE.ERROR', JSON.stringify(d.params.args.map(a=>a.value||a.description))); };
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
const KEYS = { ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, KeyM: 77, KeyE: 69, Enter: 13, Escape: 27, KeyQ: 81, KeyJ: 74, ShiftLeft: 16 };
const keyName = { ArrowDown: 'ArrowDown', ArrowUp: 'ArrowUp', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', KeyM: 'm', KeyE: 'e', Enter: 'Enter', Escape: 'Escape', KeyQ: 'q', KeyJ: 'j', ShiftLeft: 'Shift' };
const key = (type, code) => send('Input.dispatchKeyEvent', { type, code, key: keyName[code], windowsVirtualKeyCode: KEYS[code] });
async function hold(code, ms) { await key('keyDown', code); await sleep(ms); await key('keyUp', code); }
async function tap(code) { await hold(code, 60); await sleep(120); }
async function shot(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/out/${name}.png`, Buffer.from(r.result.data, 'base64')); }
const pos = () => ev('JSON.stringify((({x,y,dir})=>({x,y,dir}))(__game.player))');

await connect();
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Page.navigate', { url: 'http://localhost:8765/?quick=1&fresh=1' });
await sleep(2500);
console.log('start', await pos(), 'discovered', await ev('__game.discovered.size'));
await tap('ArrowLeft'); console.log('after tap left (turn only?)', await pos());
await hold('ArrowLeft', 900); console.log('after hold left 0.9s', await pos());
await key('keyDown', 'ShiftLeft'); await hold('ArrowDown', 900); await key('keyUp', 'ShiftLeft'); console.log('after run down 0.9s', await pos());
await tap('KeyQ'); console.log('ability active', await ev('__game.ability.active'));
await tap('KeyM'); console.log('map open', await ev('__game.map.isOpen'));
await tap('ArrowUp'); await tap('ArrowUp');
const sel = await ev('__game.map.cities[__game.map.sel].name'); console.log('map selection', sel);
await tap('Enter'); await sleep(1300);
console.log('after teleport', await pos(), 'city', await ev('__game.lastCity'), 'map open', await ev('__game.map.isOpen'));
// talk to the town NPC: NPC is at (cx+2, cy+1); spawn is (cx, cy+1)
const c = JSON.parse(await ev('JSON.stringify(__game.world.city(__game.lastCity))'));
await ev(`__game.setPlayerPos(${c.x + 2}, ${c.y + 2}, 'up')`);
await tap('KeyE'); await sleep(300);
console.log('dialog open', await ev('__game.dialog.isOpen'), JSON.stringify(await ev('document.querySelector(".dlg-title").textContent')));
fs.mkdirSync('tools/out', { recursive: true }); await shot('cdp_talk');
await tap('KeyE'); await tap('KeyE'); await tap('KeyE'); await tap('KeyE');
console.log('dialog closed', !(await ev('__game.dialog.isOpen')));
await tap('KeyJ'); console.log('journal open', await ev('__game.journal.isOpen')); await shot('cdp_journal'); await tap('Escape');
console.log('journal closed', !(await ev('__game.journal.isOpen')));
console.log('save', await ev('localStorage.getItem("sardigna.save.v1").slice(0,160)'));
chrome.kill(); process.exit(0);
