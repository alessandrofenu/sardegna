// Keyboard + touch input. Directions are kept as a stack so the latest pressed wins.
const DIR_KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const ACTION_KEYS = {
  KeyE: 'interact', Space: 'interact', Enter: 'interact', NumpadEnter: 'interact',
  KeyM: 'map', KeyJ: 'journal', KeyQ: 'ability', Escape: 'escape', KeyH: 'help', KeyF: 'eat', KeyI: 'inventory',
};

export class Input {
  constructor() {
    this.dirStack = [];
    this.pressedAt = {};
    this.run = false;
    this.runToggle = false;
    this.listeners = [];
    this.enabled = true;
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.dirStack = []; this.run = false; });
  }

  onKey(e, down) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { this.run = down; return; }
    const d = DIR_KEYS[e.code];
    if (d) {
      e.preventDefault();
      if (down) this.pressDir(d); else this.releaseDir(d);
      if (down) this.emit('dir:' + d);
      return;
    }
    const a = ACTION_KEYS[e.code];
    if (a && down && !e.repeat) { e.preventDefault(); this.emit(a); }
  }

  pressDir(d) {
    if (!this.dirStack.includes(d)) { this.dirStack.push(d); this.pressedAt[d] = performance.now(); }
  }

  releaseDir(d) { this.dirStack = this.dirStack.filter((x) => x !== d); }

  dir() { return this.enabled ? this.dirStack[this.dirStack.length - 1] || null : null; }

  heldFor(d) { return (performance.now() - (this.pressedAt[d] || 0)) / 1000; }

  running() { return this.run || this.runToggle; }

  on(fn) { this.listeners.push(fn); }

  emit(action) { for (const fn of this.listeners) fn(action); }

  // On-screen controls for touch devices.
  attachTouch(root) {
    const pad = document.createElement('div');
    pad.className = 'touch';
    pad.innerHTML = `
      <div class="dpad">
        <button data-d="up" class="up">▲</button><button data-d="left" class="left">◀</button>
        <button data-d="right" class="right">▶</button><button data-d="down" class="down">▼</button>
      </div>
      <div class="tbtns">
        <button data-a="ability" class="tb small">Q</button>
        <button data-a="run" class="tb small">CORSA</button>
        <button data-a="interact" class="tb">A</button>
      </div>`;
    root.appendChild(pad);
    for (const b of pad.querySelectorAll('[data-d]')) {
      const d = b.dataset.d;
      const on = (e) => { e.preventDefault(); this.pressDir(d); this.emit('dir:' + d); };
      const off = (e) => { e.preventDefault(); this.releaseDir(d); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    }
    for (const b of pad.querySelectorAll('[data-a]')) {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (b.dataset.a === 'run') { this.runToggle = !this.runToggle; b.classList.toggle('on', this.runToggle); }
        else this.emit(b.dataset.a);
      });
    }
    return pad;
  }
}
