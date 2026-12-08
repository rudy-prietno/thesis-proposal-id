// Slide deck: renders one slide at a time on a scaled stage,
// mounts/unmounts slide simulations, keyboard + hash navigation, outline.

import { renderMath, escapeHtml } from './markup.js';

// The stage is always 900 design px tall; its width follows the screen's aspect
// ratio, so 16:9 laptops, 16:10 laptops and 4:3 projectors are filled without bars.
// Layouts are grids, so a different width only reflows them horizontally.
const STAGE_H = 900;
const MIN_W = 1280; // narrowest layout the slides are checked at (4:3 projectors)
const MAX_W = 1760; // beyond this the stage is centred with side margins

/** University mark shown at the top right of every slide. */
const BRAND = `<div class="brand" aria-label="Universitas Gadjah Mada">
  <img src="assets/images/logo-ugm.png" alt=""><span>Universitas<br>Gadjah Mada</span></div>`;

export class Deck {
  /**
   * @param {object} o
   * @param {HTMLElement} o.stage
   * @param {HTMLElement} o.outline
   * @param {Array} o.sections  [{ number, title, slides: [{ subtitle?, layout?, body, mount? }] }]
   */
  constructor({ stage, outline, sections }) {
    this.stage = stage;
    this.outlineEl = outline;
    this.titles = new Map();
    for (const s of sections) if (!this.titles.has(s.number)) this.titles.set(s.number, s.title);
    this.pages = sections.flatMap((section) => section.slides.map((slide) => ({ section, slide })));
    this.index = -1;
    this.cleanup = null;

    this.rotated = sessionStorage.getItem('deck:rotated') === '1';
    window.addEventListener('resize', () => this.fit());
    // iOS reports the new size a moment after the rotation event, so fit again once it has settled.
    window.addEventListener('orientationchange', () => setTimeout(() => this.fit(), 300));
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('hashchange', () => this.show(this.indexFromHash()));
    this.buildOutline(sections);
    this.bindTouch();
    this.fit();
    this.show(this.indexFromHash());
  }

  indexFromHash() {
    const n = Number.parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? Math.min(Math.max(n - 1, 0), this.pages.length - 1) : 0;
  }

  fit() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Landscape view: on a portrait phone (e.g. rotation lock on) the slide is turned 90 degrees to fill the screen.
    const rotated = this.rotated && vh > vw;
    const availW = rotated ? vh : vw;
    const availH = rotated ? vw : vh;
    const aspect = availW / availH;
    const width = Math.round(Math.min(MAX_W, Math.max(MIN_W, STAGE_H * aspect)));
    // Taller than 4:3 (portrait phones, foldables, tablets upright): keep a 4:3 slide and centre it,
    // instead of stretching the slide into a tall page with a gap between content and footer.
    const height = Math.max(STAGE_H, Math.min(Math.round(width / aspect), Math.round(width * 0.75)));
    const scale = Math.min(availW / width, availH / height);
    this.scale = scale;
    this.isRotated = rotated;
    document.documentElement.classList.toggle('is-rotated', rotated);
    this.stage.style.width = `${width}px`;
    this.stage.style.height = `${height}px`;
    this.stage.style.transform = `translate(-50%, -50%)${rotated ? ' rotate(90deg)' : ''} scale(${scale})`;
    window.dispatchEvent(new CustomEvent('deck:scale', { detail: scale }));
  }

  /** Portrait phones: turn the slide 90 degrees (for phones with rotation lock on). */
  toggleRotation(on = !this.rotated) {
    this.rotated = on;
    sessionStorage.setItem('deck:rotated', on ? '1' : '0');
    this.fit();
  }

  /** Android and tablets: full screen, and keep the screen in landscape while in full screen. */
  async toggleFullscreen() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } catch { /* not supported (e.g. iPhone Safari): ignore */ }
  }

  go(delta) {
    this.show(this.index + delta);
  }

  show(index) {
    index = Math.min(Math.max(index, 0), this.pages.length - 1);
    if (index === this.index) return;
    this.cleanup?.();
    this.cleanup = null;
    this.index = index;
    if (location.hash !== `#${index + 1}`) history.replaceState(null, '', `#${index + 1}`);

    const { section, slide } = this.pages[index];
    try {
      this.stage.innerHTML = this.template(section, slide, index);
      renderMath(this.stage);
      const body = this.stage.querySelector('.slide__body');
      const dispose = slide.mount?.(body, { scale: () => this.scale });
      this.cleanup = typeof dispose === 'function' ? dispose : dispose?.dispose?.bind(dispose);
    } catch (error) {
      // One broken slide must not blank the whole talk: show the error in place.
      console.error(error);
      this.stage.innerHTML = `<article class="slide"><section class="slide__body">
        <p class="label">Slide ${index + 1} gagal dimuat</p><pre class="small">${escapeHtml(error.stack || error)}</pre></section></article>`;
    }
    this.markOutline();
  }

  /** Titles of the parents of `number`; a slide may set `crumbsOf` (shorter trail) or `crumbs` (literal text). */
  crumbs(number) {
    const parts = number.split('.');
    const parents = parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('.'));
    return parents.map((n) => this.titles.get(n)).filter(Boolean).join('  ·  ');
  }

  template(section, slide, index) {
    const body = typeof slide.body === 'function' ? slide.body() : slide.body;
    const progress = ((index + 1) / this.pages.length) * 100;
    if (slide.layout === 'cover') {
      return `<article class="slide slide--cover">${BRAND}<section class="slide__body">${body}</section>
        ${this.foot(index, false)}<div class="progress" style="width:${progress}%"></div></article>`;
    }
    const title = slide.title ?? section.title;
    const subtitle = slide.subtitle ? `<small>${slide.subtitle}</small>` : '';
    return `<article class="slide slide--${slide.layout || 'text'}">${BRAND}
      <header class="slide__head">
        <div class="slide__num">${section.number}</div>
        <div class="slide__crumbs">${escapeHtml(slide.crumbs ?? this.crumbs(slide.crumbsOf ?? section.number)) || '&nbsp;'}</div>
        <h1 class="slide__title">${title}${subtitle}</h1>
      </header>
      <section class="slide__body">${body}</section>
      ${this.foot(index)}
      <div class="progress" style="width:${progress}%"></div>
    </article>`;
  }

  /** Footer: university motto above a rule (not on the cover-style slides) and the page number. */
  foot(index, motto = true) {
    return `<footer class="slide__foot${motto ? '' : ' slide__foot--plain'}"><span></span>
      <span class="motto">${motto ? 'Merakyat, Mandiri, Berkelanjutan | Inclusive, Self-Reliant, Sustainable' : ''}</span>
      <span class="page">${index + 1} / ${this.pages.length}</span></footer>`;
  }

  onKey(e) {
    if (e.target.closest?.('input, select, textarea')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key;
    if (this.outlineEl.classList.contains('is-open') && key === 'Escape') return this.toggleOutline(false);
    if (['ArrowRight', 'PageDown', ' '].includes(key)) { e.preventDefault(); this.go(1); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(key)) { e.preventDefault(); this.go(-1); }
    else if (key === 'Home') this.show(0);
    else if (key === 'End') this.show(this.pages.length - 1);
    else if (key === 'o' || key === 'O') this.toggleOutline();
    else if (key === 'f' || key === 'F') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.();
    }
  }

  /**
   * Phones and tablets: swipe left/right to change slide, plus on-screen buttons (shown only on touch screens).
   * A swipe that starts on an interactive control (slider, 3D view, button, menu) is left to that control.
   */
  bindTouch() {
    const IGNORE = 'input, select, textarea, button, canvas, a, .outline, .player, [data-noswipe]';
    let start = null;
    window.addEventListener('touchstart', (e) => {
      start = null;
      if (e.touches.length !== 1 || e.target.closest?.(IGNORE)) return;
      if (window.visualViewport && window.visualViewport.scale > 1.05) return; // zoomed in: let the user pan
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, time: Date.now() };
    }, { passive: true });
    window.addEventListener('touchend', (e) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const sx = t.clientX - start.x;
      const sy = t.clientY - start.y;
      // In the rotated view the slide's x axis points down the screen.
      const dx = this.isRotated ? sy : sx;
      const dy = this.isRotated ? sx : sy;
      const quick = Date.now() - start.time < 800;
      start = null;
      if (quick && Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) this.go(dx < 0 ? 1 : -1);
    }, { passive: true });

    const nav = document.createElement('div');
    nav.className = 'touch-nav';
    const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const canFull = document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function';
    nav.innerHTML = `<button type="button" data-go="-1" aria-label="Slide sebelumnya">${icon('<path d="M15 5l-7 7 7 7"/>')}</button>
      <button type="button" data-menu aria-label="Daftar isi">${icon('<path d="M4 6h16M4 12h16M4 18h16"/>')}</button>
      <button type="button" data-rotate class="only-portrait" aria-label="Tampilan lanskap">${icon(
        '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M8 3h5l-2-2m2 2l-2 2"/>')}</button>
      ${canFull ? `<button type="button" data-full aria-label="Layar penuh">${icon(
        '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button>` : ''}
      <button type="button" data-go="1" aria-label="Slide berikutnya">${icon('<path d="M9 5l7 7-7 7"/>')}</button>`;
    nav.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-menu')) this.toggleOutline();
      else if (b.hasAttribute('data-rotate')) this.toggleRotation();
      else if (b.hasAttribute('data-full')) this.toggleFullscreen();
      else this.go(Number(b.dataset.go));
    });
    document.body.append(nav);
  }

  buildOutline(sections) {
    const first = new Map();
    this.pages.forEach(({ section }, i) => { if (!first.has(section.number)) first.set(section.number, i); });
    const rows = [...first].map(([number, page]) => {
      const depth = number.split('.').length;
      return `<li class="depth-${depth}" data-number="${number}"><button data-page="${page}">
        <span class="o-num">${number}</span><span class="o-title">${this.titles.get(number)}</span>
        <span class="o-page">${page + 1}</span></button></li>`;
    });
    this.outlineEl.innerHTML = `<div class="outline__inner"><h2>Daftar isi</h2>
      <p>Klik (atau ketuk) untuk melompat. Tekan <kbd>O</kbd> atau <kbd>Esc</kbd> untuk menutup.</p><ol>${rows.join('')}</ol></div>`;
    this.outlineEl.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-page]');
      if (button) { this.show(Number(button.dataset.page)); this.toggleOutline(false); }
      else if (e.target === this.outlineEl) this.toggleOutline(false);
    });
  }

  markOutline() {
    const current = this.pages[this.index].section.number;
    for (const li of this.outlineEl.querySelectorAll('li')) {
      li.classList.toggle('is-current', li.dataset.number === current);
    }
  }

  toggleOutline(open = !this.outlineEl.classList.contains('is-open')) {
    this.outlineEl.classList.toggle('is-open', open);
  }
}
