// Side-by-side final layouts of one order under several q settings, with the recommended setting.
// Order, recursion and η controls are the ones of the 8.1.1.x playback slides.

import { packCustomerOrder, makeConfig, packingUtilization, itemOrderKey } from '../engine/packing.js';
import { sortedBy } from '../engine/numeric.js';
import { Viewer3D } from '../viewer/viewer3d.js';
import { colorMap } from '../viewer/palette.js';
import { litres, percent } from './format.js';
import { productOf, orderFor, orderControlsHtml, applyOrderControl, countKinds, recommendSetting } from './packing-orders.js';

const SETTING = {
  'first-wall': { title: 'Wall-building', key: '(z, x, y)', short: 'wall' },
  'first-layer': { title: 'Layer-building', key: '(y, x, z)', short: 'layer' },
  'first-column': { title: 'Column-building', key: '(x, y, z)', short: 'column' },
  'best-wall': { title: 'Best Fit', key: 'kosong → susunan → (z, x, y)', short: 'BF' },
};

/** "wall", "wall dan layer", "wall, layer, dan column" */
const joinNames = (names) => (names.length < 3 ? names.join(' dan ') : `${names.slice(0, -1).join(', ')}, dan ${names.at(-1)}`);
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * @param {object} options
 *   configs    [insertion, construction] pairs, listed in the fixed configuration order
 *   customer   initial order (a DEMOS id); recursive, eta as on the playback slides
 */
export function mountPackingCompare(root, ctx, { configs, customer = 'DEMO7', recursive = true, eta = 0.7 }) {
  const o = { customer, recursive, eta };
  const settings = configs.map(([ins, con]) => ({ ins, con, ...SETTING[`${ins}-${con}`] }));
  root.innerHTML = `<div class="cmp">
    <div class="sim__bar">${orderControlsHtml(o)}</div>
    <div class="cmp__cols" style="grid-template-columns:repeat(${settings.length},minmax(0,1fr))">
      ${settings.map((s) => `<div class="cmp__col">
        <div class="cmp__head"><b>${s.title}</b><span class="mono small muted">${s.key}</span></div>
        <div class="sim__view"><span class="cmp__badge"></span></div><dl class="kv"></dl></div>`).join('')}
    </div>
    <div class="cmp__verdict"></div></div>`;
  const bar = root.querySelector('.sim__bar');
  const cols = [...root.querySelectorAll('.cmp__col')];
  const views = cols.map((col) => new Viewer3D(col.querySelector('.sim__view'), { scale: ctx.scale }));
  const verdict = root.querySelector('.cmp__verdict');

  const draw = (viewer, cardboards, colors) => {
    viewer.clear('scene');
    // Narrow (portrait) columns: stack the cartons like shelves so they fill the view.
    const stack = viewer.camera.aspect < 1.1;
    const gap = stack ? 140 : 120;
    let shift = 0;
    for (const c of cardboards) {
      const offset = stack ? [0, 0, shift] : [shift, 0, 0];
      viewer.container('scene', c.kind.inner, { offset, label: c.kind.id });
      for (const p of c.placements) viewer.box('scene', p.point, p.size, { offset, color: colors.get(productOf(p.item)) });
      shift += (stack ? c.kind.inner[2] : c.kind.inner[0]) + gap;
    }
    if (!cardboards.length) return;
    const maxDim = (d) => Math.max(...cardboards.map((c) => c.kind.inner[d]));
    const extent = stack ? [maxDim(0), maxDim(1), shift - gap] : [shift - gap, maxDim(1), maxDim(2)];
    viewer.frame([0, 0, 0], extent, { direction: [0.5, 0.9, 1.05], margin: 1.06 });
  };

  const render = () => {
    const order = orderFor(o.customer, o.recursive);
    const colors = colorMap(sortedBy(order.items, itemOrderKey).map(productOf));
    const runs = settings.map((s) =>
      packCustomerOrder(order.items, order.cartons, makeConfig(s.ins, s.con, o.eta), { recursive: o.recursive }));
    const pick = recommendSetting(runs);

    runs.forEach((run, i) => {
      draw(views[i], run.cardboards, colors);
      const placed = run.complete ? order.items.length : 0;
      const role = !pick.complete || !pick.tied.includes(i) ? '' : i === pick.index ? 'terpilih' : 'seri';
      cols[i].classList.toggle('cmp__col--best', role === 'terpilih');
      cols[i].querySelector('.cmp__badge').innerHTML = role
        ? `<span class="status ${role === 'terpilih' ? 'status--sel' : 'status--skip'}">${role}</span>` : '';
      cols[i].querySelector('.kv').innerHTML = `<dt>Produk terkemas</dt><dd>${placed} / ${order.items.length}</dd>
        <dt>Kardus terpakai</dt><dd>${countKinds(run.cardboards) || '—'}</dd>
        <dt>Σ volume dalam</dt><dd>${run.complete ? litres(run.cardboards.reduce((s, c) => s + c.kind.volume, 0)) : '—'}</dd>
        <dt>Pemanfaatan volume</dt><dd>${run.complete ? percent(packingUtilization(run.cardboards)) : '—'}</dd>`;
    });
    verdict.innerHTML = verdictHtml(settings, runs, pick, order);
  };

  bar.addEventListener('change', (e) => {
    if (applyOrderControl(o, e.target, bar)) render();
  });
  render();
  return () => views.forEach((v) => v.dispose());
}

/** The recommended setting and, on separate lines, the shared value and why ties resolve to it. */
function verdictHtml(settings, runs, pick, order) {
  if (!pick.complete) {
    return `<p class="label">Rekomendasi untuk pesanan ini</p><p class="cmp__pick">—</p>
      <p class="small">Tidak ada aturan yang memuat seluruh produk pesanan ini.</p>`;
  }
  const best = settings[pick.index];
  const run = runs[pick.index];
  const value = `${percent(packingUtilization(run.cardboards))} (${countKinds(run.cardboards)})`;
  let lines;
  if (pick.tied.length === 1) lines = [`Pemanfaatan volume tertinggi: ${value}.`];
  else if (pick.tied.length === settings.length) {
    lines = [`${settings.length === 3 ? 'Ketiga' : 'Keempat'} aturan sama-sama menghasilkan ${value}.`,
      `${capitalize(best.short)} dipilih karena paling awal dalam urutan tetap.`];
  } else {
    lines = [`${capitalize(joinNames(pick.tied.map((i) => settings[i].short)))} sama-sama menghasilkan ${value}.`,
      `${capitalize(best.short)} dipilih karena lebih awal dalam urutan tetap.`];
  }
  return `<p class="label">Rekomendasi untuk pesanan ini</p>
    <p class="cmp__pick">${best.title} <span class="mono">${best.key}</span></p>
    ${lines.map((l) => `<p class="small">${l}</p>`).join('')}
    ${order.note ? `<p class="tiny muted">${order.note}</p>` : ''}`;
}
