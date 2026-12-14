// Pokémon-style dialog box with a typewriter effect and optional multiple choices.
// A page: { title, subtitle, text, choices?: [string], onChoice?: (i) => pages[] | void }
export class Dialog {
  constructor(root) {
    this.el = document.createElement('div');
    this.el.className = 'dialog pixel-box';
    this.el.innerHTML = '<div class="dlg-head"><span class="dlg-title"></span><span class="dlg-sub"></span></div><div class="dlg-text"></div><div class="dlg-choices"></div><div class="dlg-more">▼</div>';
    root.appendChild(this.el);
    this.$title = this.el.querySelector('.dlg-title');
    this.$sub = this.el.querySelector('.dlg-sub');
    this.$text = this.el.querySelector('.dlg-text');
    this.$choices = this.el.querySelector('.dlg-choices');
    this.$more = this.el.querySelector('.dlg-more');
    this.isOpen = false;
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.dlg-choice')) return;
      e.preventDefault();
      this.advance();
    });
  }

  open(pages, onClose) {
    this.pages = pages.filter(Boolean);
    if (!this.pages.length) return;
    this.i = 0;
    this.onClose = onClose;
    this.isOpen = true;
    this.el.classList.add('open');
    this.showPage();
  }

  get page() { return this.pages[this.i]; }

  showPage() {
    const p = this.page;
    this.$title.textContent = p.title || '';
    this.$sub.textContent = p.subtitle || '';
    this.full = p.text || '';
    this.shown = 0;
    this.typing = true;
    this.sel = 0;
    this.$text.textContent = '';
    this.$choices.innerHTML = '';
    this.$more.style.visibility = 'hidden';
  }

  renderChoices() {
    const p = this.page;
    this.$choices.innerHTML = '';
    p.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'dlg-choice' + (i === this.sel ? ' sel' : '');
      b.textContent = c;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.sel = i; this.choose(); });
      // only a real mouse movement selects (a still pointer over freshly drawn buttons must not override the keyboard)
      b.addEventListener('mousemove', (e) => { if ((e.movementX || e.movementY) && this.sel !== i) { this.sel = i; this.highlight(); } });
      this.$choices.appendChild(b);
    });
  }

  highlight() { [...this.$choices.children].forEach((b, i) => b.classList.toggle('sel', i === this.sel)); }

  update(dt) {
    if (!this.isOpen || !this.typing) return;
    this.shown += dt * 70;
    const n = Math.min(this.full.length, Math.floor(this.shown));
    this.$text.textContent = this.full.slice(0, n);
    if (n >= this.full.length) {
      this.typing = false;
      if (this.page.choices) this.renderChoices();
      else this.$more.style.visibility = 'visible';
    }
  }

  moveChoice(d) {
    if (!this.isOpen || !this.page.choices) return;
    if (this.typing) { this.shown = this.full.length; this.update(0); } // arrows also finish the text
    const n = this.page.choices.length;
    this.sel = (this.sel + d + n) % n;
    this.highlight();
  }

  choose() {
    const p = this.page;
    const next = p.onChoice ? p.onChoice(this.sel) : null;
    if (next && next.length) { this.pages = next; this.i = 0; this.showPage(); }
    else this.close();
  }

  advance(skipAll = false) {
    if (!this.isOpen) return;
    if (skipAll) return this.close();
    if (this.typing) { this.shown = this.full.length; this.update(0); return; }
    if (this.page.choices) return this.choose();
    this.i++;
    if (this.i >= this.pages.length) this.close();
    else this.showPage();
  }

  close() {
    this.isOpen = false;
    this.el.classList.remove('open');
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
