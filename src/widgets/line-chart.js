// Minimal SVG line chart with a vertical cursor (iteration marker).

const fmt = (v) => (Math.abs(v) >= 1000 ? v.toLocaleString('id-ID', { maximumFractionDigits: 0 })
  : v.toLocaleString('id-ID', { maximumFractionDigits: 2 }));

export class LineChart {
  /**
   * @param {HTMLElement} host
   * @param {object} o
   * @param {Array<{name, color, values: (number|null)[], dots?: boolean, dashed?: boolean}>} o.series
   */
  constructor(host, { series, width = 520, height = 200, yLabel = '', yMin, yMax, legend = true }) {
    this.series = series;
    // Draw at the host's real width so axis text keeps the same size on every screen.
    this.w = host.clientWidth > 200 ? Math.round(host.clientWidth) : width;
    width = this.w;
    this.h = height;
    this.m = { l: 70, r: 12, t: 12, b: 26 };
    const values = series.flatMap((s) => s.values).filter((v) => v !== null && Number.isFinite(v));
    let lo = yMin ?? Math.min(...values);
    let hi = yMax ?? Math.max(...values);
    if (hi === lo) { hi += 1; lo -= 1; }
    const padY = (hi - lo) * 0.08;
    this.lo = yMin ?? lo - padY;
    this.hi = yMax ?? hi + padY;
    this.n = Math.max(...series.map((s) => s.values.length));

    const div = document.createElement('div');
    div.innerHTML = `<svg class="chart" viewBox="0 0 ${width} ${height}" width="100%">${this.axes(yLabel)}
      ${series.map((s) => this.path(s)).join('')}<line class="cursor" y1="${this.m.t}" y2="${height - this.m.b}"/></svg>
      ${legend ? `<div class="view-legend" style="position:static;margin-top:4px">${series.map((s) =>
        `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>` : ''}`;
    host.append(div);
    this.cursorEl = div.querySelector('.cursor');
  }

  x(i) { return this.m.l + (i / Math.max(1, this.n - 1)) * (this.w - this.m.l - this.m.r); }

  y(v) { return this.m.t + (1 - (v - this.lo) / (this.hi - this.lo)) * (this.h - this.m.t - this.m.b); }

  axes(yLabel) {
    const ticks = [0, 0.5, 1].map((k) => this.lo + k * (this.hi - this.lo));
    const xTicks = [0, Math.floor((this.n - 1) / 2), this.n - 1];
    return `${ticks.map((v) => `<line class="grid" x1="${this.m.l}" x2="${this.w - this.m.r}" y1="${this.y(v)}" y2="${this.y(v)}"/>
      <text x="${this.m.l - 6}" y="${this.y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}
      ${xTicks.map((i) => `<text x="${this.x(i)}" y="${this.h - 8}" text-anchor="middle">${i}</text>`).join('')}
      <text x="${this.m.l}" y="${this.m.t - 2}" style="font-family:var(--sans)">${yLabel}</text>`;
  }

  path(s) {
    if (s.dots) {
      return s.values.map((v, i) => (v === null ? '' : `<circle cx="${this.x(i)}" cy="${this.y(v)}" r="2.2" fill="${s.color}"/>`)).join('');
    }
    let d = '';
    s.values.forEach((v, i) => {
      if (v === null) return;
      d += `${d ? 'L' : 'M'}${this.x(i).toFixed(1)},${this.y(v).toFixed(1)}`;
    });
    return `<path class="line" d="${d}" stroke="${s.color}" ${s.dashed ? 'stroke-dasharray="4 3"' : ''}/>`;
  }

  cursor(i) {
    const x = this.x(i);
    this.cursorEl.setAttribute('x1', x);
    this.cursorEl.setAttribute('x2', x);
  }
}
