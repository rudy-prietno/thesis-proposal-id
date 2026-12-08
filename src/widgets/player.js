// Step player: reset, previous, play/pause, next, slider and a counter.

export class Player {
  /**
   * @param {HTMLElement} host
   * @param {object} o
   * @param {number} o.count             Number of states (steps + 1).
   * @param {(i: number) => void} o.onChange
   * @param {(i: number, n: number) => string} [o.label]
   * @param {number} [o.interval]        Autoplay delay in ms.
   */
  constructor(host, { count, onChange, label, interval = 650 }) {
    this.onChange = onChange;
    this.label = label || ((i, n) => `langkah ${i} / ${n - 1}`);
    this.interval = interval;
    this.timer = null;
    host.insertAdjacentHTML('beforeend', `<div class="player">
      <button class="btn" data-act="reset" title="Ke awal">«</button>
      <button class="btn" data-act="prev" title="Mundur satu langkah">‹</button>
      <button class="btn btn--primary" data-act="play">Putar</button>
      <button class="btn" data-act="next" title="Maju satu langkah">›</button>
      <input type="range" min="0" value="0" step="1" aria-label="Langkah">
      <span class="count"></span></div>`);
    this.el = host.lastElementChild;
    this.range = this.el.querySelector('input');
    this.counter = this.el.querySelector('.count');
    this.playButton = this.el.querySelector('[data-act="play"]');
    this.el.addEventListener('click', (e) => {
      const act = e.target.closest('button')?.dataset.act;
      if (act === 'reset') this.set(0);
      if (act === 'prev') this.set(this.index - 1);
      if (act === 'next') this.set(this.index + 1);
      if (act === 'play') this.toggle();
    });
    this.range.addEventListener('input', () => this.set(Number(this.range.value)));
    this.setCount(count);
  }

  setCount(count, index = 0) {
    this.stop();
    this.count = count;
    this.range.max = String(Math.max(0, count - 1));
    this.index = -1;
    this.set(index);
  }

  set(index, { fromTimer = false } = {}) {
    index = Math.min(Math.max(index, 0), this.count - 1);
    if (!fromTimer) this.stop();
    if (index === this.index) return;
    this.index = index;
    this.range.value = String(index);
    this.counter.textContent = this.label(index, this.count);
    this.onChange(index);
  }

  toggle() {
    if (this.timer) return this.stop();
    if (this.index >= this.count - 1) this.set(0);
    this.playButton.textContent = 'Jeda';
    this.timer = setInterval(() => {
      if (this.index >= this.count - 1) return this.stop();
      this.set(this.index + 1, { fromTimer: true });
    }, this.interval);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    if (this.playButton) this.playButton.textContent = 'Putar';
  }

  dispose() {
    this.stop();
  }
}
