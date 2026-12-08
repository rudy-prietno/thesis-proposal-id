// Stage 1 playback: one order packed with EP, product by product in 3D.
// Every product is shown in three phases:
//   1 estimate — the candidate extreme points, ranked by the q key;
//   2 plan     — each (point, orientation) checked; the chosen one shown as a ghost;
//   3 place    — the product placed and the new extreme points it creates.
// Used by the FFD slides (wall / layer / column) and the best-fit slide.

import { packCustomerOrder, makeConfig, itemOrderKey, allowedCartonTypes } from '../engine/packing.js';
import { CONSTRUCTION_KEYS, orientations } from '../engine/geometry.js';
import { sortedBy } from '../engine/numeric.js';
import { Viewer3D } from '../viewer/viewer3d.js';
import { colorMap, STATUS } from '../viewer/palette.js';
import { Player } from '../widgets/player.js';
import { CHECK_LABELS, CHECK_ORDER, fmtPoint, fmtSize, litres, percent } from './format.js';
import { DEMOS, products, productOf, orderFor, etaText, orderControlsHtml, applyOrderControl, countKinds } from './packing-orders.js';

const PHASES = { estimate: 'estimasi titik', plan: 'rencana penempatan', place: 'penempatan' };
const SHORT = { estimate: 'estimasi', plan: 'rencana', place: 'penempatan' };
const GAP_X = 120;
const GAP_Y = 160;
const MAX_EP_ROWS = 5; // the chosen point is always listed as well

/**
 * @param {HTMLElement} root
 * @param {object} ctx      Deck context ({ scale }).
 * @param {object} options
 *   insertion/construction  q setting; eta and recursive control the eta recursion.
 *   customer                initial order: a DEMOS id.
 *   show                    'steps' | 'candidates' (best fit: ghost every feasible candidate)
 *   controls                { customer, recursion } booleans; the recursion control includes the eta input.
 */
export function mountPackingSim(root, ctx, options) {
  const o = { insertion: 'first', construction: 'wall', eta: 0.7, recursive: false, customer: DEMOS[0].id, show: 'steps',
    controls: { customer: true, recursion: true }, ...options };

  root.innerHTML = `<div class="sim sim--packing">
    <div class="sim__view"><div class="view-note"></div><div class="view-legend"></div></div>
    <div class="sim__bar sim__bar--packing"></div>
    <aside class="sim__panel"></aside></div>`;
  const view = root.querySelector('.sim__view');
  const bar = root.querySelector('.sim__bar');
  const panel = root.querySelector('.sim__panel');
  const note = root.querySelector('.view-note');
  const legend = root.querySelector('.view-legend');
  const viewer = new Viewer3D(view, { scale: ctx.scale });

  let order;
  let run;
  let steps;
  let slots;
  let colors;
  let framed = null; // slot ids the camera currently fits
  const player = new Player(bar, { count: 1, onChange: (k) => render(k), label: (i) => stepLabel(steps, order, i), interval: 900 });
  bar.insertAdjacentHTML('beforeend', orderControlsHtml(o, o.controls));
  bar.addEventListener('change', (e) => {
    if (applyOrderControl(o, e.target, bar)) compute();
  });

  function compute() {
    order = orderFor(o.customer, o.recursive);
    run = packCustomerOrder(order.items, order.cartons, makeConfig(o.insertion, o.construction, o.eta), { recursive: o.recursive });
    steps = buildSteps(run.log);
    slots = layoutSlots(run.log);
    order.sorted = sortedBy(order.items, itemOrderKey);
    colors = colorMap(order.sorted.map(productOf));
    legend.innerHTML = [...colors].map(([id, c]) =>
      `<span title="${products.get(id).name}"><i style="background:${c}"></i>${id}${products.get(id).fragile ? ' (rapuh)' : ''}${products.get(id).cold ? ' (dingin)' : ''}</span>`).join('');
    framed = null;
    player.setCount(steps.length + 1);
  }

  /** Fit the cartons on screen; refit only when a carton appears, so manual rotation survives ordinary steps. */
  function frameCamera(state) {
    const ids = [...state.attempts.values()].filter((a) => a.status !== 'failed').map((a) => a.id);
    if (!ids.length && slots.has(1)) ids.push(1);
    const key = ids.join();
    if (!ids.length || key === framed) return;
    framed = key;
    const shown = ids.map((id) => slots.get(id));
    const max = [0, 1, 2].map((d) => Math.max(...shown.map((s) => s.offset[d] + s.kind.inner[d])));
    // Pad the frame so the axis arrows past the first carton stay in view.
    viewer.frame([0, 0, 0], max.map((v) => v * 1.12), { direction: [0.55, 0.85, 1.05], margin: 1.24 });
  }

  function render(k) {
    if (!run) return; // the player reports step 0 before the first compute()
    const state = stateAt(steps, k);
    const step = steps[k - 1];
    viewer.clear('scene');
    frameCamera(state);
    if (k === 0) drawStart();
    drawCartons(state, step);
    if (step?.kind === 'place') drawFocus(step);
    panel.innerHTML = panelHtml(o, run, order, k, state, step, colors, k === steps.length);
    note.textContent = noteText(o, step, k);
  }

  /** Step 0: the first carton to be opened, still empty, with its single EP (0, 0, 0). */
  function drawStart() {
    const first = slots.get(1);
    if (!first) return;
    viewer.container('scene', first.kind.inner, { offset: first.offset, label: `#1 ${first.kind.id} · kosong` });
    viewer.axes('scene', first.kind.inner, first.offset);
    viewer.point('scene', [0, 0, 0], { offset: first.offset, color: STATUS.accent, radius: Math.min(...first.kind.inner) * 0.03 });
    viewer.label('scene', [0, 0, 0], 'EP awal (0, 0, 0)', 'ep', { offset: first.offset, className: 'is-first' });
  }

  function drawCartons(state, step) {
    const placing = step?.kind === 'place' && step.phase === 'place';
    const committed = placing ? step.entries.find((e) => e.committed) : null;
    for (const a of state.attempts.values()) {
      if (a.status === 'failed') continue;
      const slot = slots.get(a.id);
      const faded = a.status === 'replaced' || a.status === 'discarded';
      const tag = `Kardus ${a.id} · ${a.kind.id}${STATUS_TAGS[a.status] || ''}`;
      viewer.container('scene', a.kind.inner, { offset: slot.offset, label: tag, color: faded ? 0x9a9890 : 0x17191e });
      if (a.id === 1 && !faded) viewer.axes('scene', a.kind.inner, slot.offset);
      for (const p of a.placed) {
        const isNew = committed && committed.attempt === a.id && p === committed.chosen;
        viewer.box('scene', p.point, p.size, {
          offset: slot.offset,
          color: colors.get(productOf(p.item)),
          opacity: faded ? 0.18 : 1,
          edge: isNew ? STATUS.accent : 0x17191e,
          edgeOpacity: isNew ? 1 : faded ? 0.15 : 0.55,
          animate: isNew,
        });
      }
    }
  }

  /** Points, statuses and the planned / placed product of the current step, by phase. */
  function drawFocus(step) {
    const entry = step.entries.find((e) => e.committed) || step.entries.at(-1);
    const offset = slots.get(entry.attempt).offset;
    const r = Math.max(5, Math.min(...entry.kind.inner) * 0.022);

    if (step.phase === 'place') {
      // New candidate set created by this placement (used by the next product).
      entry.epAfter.forEach((p, rank) => {
        viewer.point('scene', p, { offset, color: 0x2b5d7c, radius: r });
        if (rank < 6) viewer.label('scene', p, `${rank + 1}`, 'ep', { offset });
      });
      return;
    }

    const status = step.phase === 'plan' ? pointStatus(entry) : new Map();
    entry.epBefore.forEach((p, rank) => {
      const s = status.get(p.join());
      const color = s === 'selected' ? STATUS.accent : s === 'rejected' ? STATUS.fail : STATUS.ink;
      viewer.point('scene', p, { offset, color, radius: s === 'selected' ? r * 1.5 : r });
      if (rank < 8 || s === 'selected') {
        viewer.label('scene', p, `${rank + 1}`, 'ep', { offset, className: s === 'selected' ? 'is-first' : '' });
      }
    });
    if (step.phase !== 'plan') return;
    if (o.show === 'candidates') {
      for (const row of entry.rows) {
        if (row.status !== 'feasible') continue;
        viewer.box('scene', row.point, row.size, { offset, color: '#2f6f4f', opacity: 0.14, edge: STATUS.pass, edgeOpacity: 0.6 });
      }
    }
    if (entry.chosen) {
      viewer.box('scene', entry.chosen.point, entry.chosen.size, {
        offset, color: colors.get(productOf(entry.item)), opacity: 0.35, edge: STATUS.accent, edgeOpacity: 1,
      });
    }
  }

  compute();
  return () => { player.dispose(); viewer.dispose(); };
}

// ------------------------------------------------------------------ playback

/** One placement decision per product, split into three phases; recursion markers stay single steps. */
function buildSteps(log) {
  const groups = [];
  let group = null;
  for (const e of log) {
    if (e.recursionStart || e.recursion) {
      groups.push({ kind: e.recursionStart ? 'recursion-start' : 'recursion-end', entry: e });
      group = null;
      continue;
    }
    if (!group || group.item.id !== e.item.id || group.depth !== e.depth || group.done) {
      group = { kind: 'place', item: e.item, depth: e.depth, entries: [] };
      groups.push(group);
    }
    group.entries.push(e);
    if (e.committed) group.done = true;
  }
  return groups.flatMap((g) => (g.kind === 'place' ? Object.keys(PHASES).map((phase) => ({ ...g, phase })) : [g]));
}

const STATUS_TAGS = { recursing: ' · dikemas ulang', replaced: ' · diganti', discarded: ' · ditolak' };

/**
 * Cartons existing after k steps. A placement is applied only in its 'place' phase.
 * Cartons opened inside a running recursion are a trial: they join the current solution only once accepted.
 */
function stateAt(steps, k) {
  const attempts = new Map();
  const stack = [];
  let maxId = 0;
  for (const s of steps.slice(0, k)) {
    if (s.kind === 'recursion-start') {
      stack.push({ parent: s.entry.attempt, from: maxId + 1 });
      attempts.get(s.entry.attempt).status = 'recursing';
    } else if (s.kind === 'recursion-end') {
      const r = stack.pop();
      const children = [...attempts.values()].filter((a) => a.id >= r.from);
      if (s.entry.accepted) {
        attempts.get(r.parent).status = 'replaced';
        for (const a of children) a.trial = stack.length > 0;
      } else {
        attempts.get(r.parent).status = 'open';
        for (const a of children) a.status = 'discarded';
      }
    } else {
      for (const e of s.entries) {
        if (!attempts.has(e.attempt)) {
          attempts.set(e.attempt, { id: e.attempt, kind: e.kind, depth: e.depth, placed: [], status: 'failed', trial: stack.length > 0 });
        }
        maxId = Math.max(maxId, e.attempt);
        if (!e.committed) continue;
        const a = attempts.get(e.attempt);
        if (s.phase === 'place') Object.assign(a, { placed: e.after, status: 'open' });
        else if (a.status === 'failed') a.status = 'open'; // a newly opened carton is visible (empty) while planning
      }
    }
  }
  return { attempts };
}

/** Each committed carton gets a slot; recursion depth d is drawn in row d (further back). */
function layoutSlots(log) {
  const rows = [];
  const slots = new Map();
  for (const e of log) {
    if (!e.committed || !e.opening) continue;
    rows[e.depth] ??= { x: 0, width: 0 };
    const row = rows[e.depth];
    slots.set(e.attempt, { kind: e.kind, depth: e.depth, offset: [row.x, 0, 0] });
    row.x += e.kind.inner[0] + GAP_X;
    row.width = Math.max(row.width, e.kind.inner[1]);
  }
  let y = 0;
  rows.forEach((row, depth) => {
    for (const s of slots.values()) if (s.depth === depth) s.offset[1] = y;
    y += (row?.width ?? 0) + GAP_Y;
  });
  return slots;
}

function pointStatus(entry) {
  const status = new Map();
  for (const row of entry.rows) {
    const key = row.point.join();
    if (row.status === 'selected') status.set(key, 'selected');
    else if (row.status === 'rejected' && !status.has(key)) status.set(key, 'rejected');
    else if (row.status === 'feasible' && status.get(key) !== 'selected') status.set(key, 'feasible');
  }
  return status;
}

function stepLabel(steps, order, i) {
  if (!steps || !i) return 'mulai';
  const s = steps[i - 1];
  if (s.kind !== 'place') return 'rekursi η';
  const rank = order.sorted.findIndex((u) => u.id === s.item.id) + 1;
  return `produk ${rank}/${order.items.length} · ${SHORT[s.phase]}`;
}

// --------------------------------------------------------------------- panel

const keyName = (construction) => ({ wall: 'z, x, y', layer: 'y, x, z', column: 'x, y, z' })[construction];

/** What the colours in the view mean at this step; the rule itself is already the slide title. */
function noteText(o, step, k) {
  if (!k) return 'Kardus kosong hanya punya satu titik ekstrem, (0, 0, 0).';
  if (step.kind !== 'place') return 'Rekursi η: kardus dengan pemanfaatan di bawah η dikemas ulang.';
  if (step.phase === 'estimate') return 'Estimasi titik: angka = urutan pemeriksaan titik ekstrem menurut kunci.';
  if (step.phase === 'plan' && o.show === 'candidates') {
    return 'Rencana: hijau = semua kandidat layak, oranye = kandidat terpilih (nilai terkecil), merah = titik ditolak.';
  }
  if (step.phase === 'plan') return 'Rencana: merah = ditolak, oranye = titik terpilih, bayangan = posisi rencana produk.';
  return 'Penempatan: produk diletakkan; titik biru = titik ekstrem baru untuk produk berikutnya.';
}

function panelHtml(o, run, order, k, state, step, colors, last) {
  const open = [...state.attempts.values()].filter((a) => (a.status === 'open' || a.status === 'recursing') && !a.trial);
  const placed = open.reduce((s, a) => s + a.placed.length, 0);
  const used = open.reduce((s, a) => s + a.placed.reduce((t, p) => t + p.item.volume, 0), 0);
  const capacity = open.reduce((s, a) => s + a.kind.volume, 0);
  const ends = !k || last; // the final result is shown before the first step and after the last one
  const extra = [
    o.recursive && `<dt>Ambang η</dt><dd>${etaText(o.eta)} (${percent(o.eta, 0)})</dd>`,
    ends && `<dt>Hasil akhir</dt><dd>${run.cardboards.length} kardus · ${percent(pvk(run.cardboards))}</dd>`,
    ends && o.recursive && `<dt>Cek η hasil akhir</dt><dd>${run.cardboards.map((c) =>
      `${c.kind.id} ${percent(c.utilization)} ${c.utilization >= o.eta ? '≥' : '&lt;'} η`).join('<br>')}</dd>`,
  ].filter(Boolean).join('');
  const summary = `<div class="panel-block"><h3>Ringkasan</h3>
    <div class="stat-row"><div><span>Produk terkemas</span><b>${placed} / ${order.items.length}</b></div>
      <div><span>Kardus terpakai</span><b>${countKinds(open) || '—'}</b></div>
      <div><span>Pemanfaatan volume</span><b>${capacity ? percent(used / capacity) : '—'}</b></div></div>
    ${extra ? `<dl class="kv" style="margin-top:6px">${extra}</dl>` : ''}</div>`;

  if (!k) return orderBlock(order, colors) + summary;
  if (step.kind === 'recursion-start') return recursionStartHtml(step.entry, o, state) + summary;
  if (step.kind === 'recursion-end') return recursionEndHtml(step.entry) + summary;
  return itemHtml(step, order) + cartonsHtml(o, step) + epTableHtml(o, step) + checksHtml(step) + summary;
}

const pvk = (cardboards) => {
  const inner = cardboards.reduce((s, c) => s + c.kind.volume, 0);
  return inner ? cardboards.reduce((s, c) => s + c.placements.reduce((t, p) => t + p.item.volume, 0), 0) / inner : 0;
};

/** Small markers after a product name: needs refrigeration, fragile. */
const tags = (p) => [p.cold && 'dingin', p.fragile && 'rapuh'].filter(Boolean)
  .map((t) => ` <span class="status status--skip">${t}</span>`).join('');

function orderBlock(order, colors) {
  const groups = [];
  for (const item of order.sorted) {
    const pid = productOf(item);
    const last = groups.at(-1);
    if (last?.pid === pid) last.n++;
    else groups.push({ pid, n: 1, item });
  }
  const rows = groups.map((g) => `<tr><td><span class="swatch" style="background:${colors.get(g.pid)}"></span></td>
    <td class="text">${products.get(g.pid).name}${tags(products.get(g.pid))}</td><td>${fmtSize(g.item.size)}</td><td class="num">${g.n}</td></tr>`).join('');
  return `<div class="panel-block"><h3>Urutan produk (tidak rapuh → volume menurun → ID)</h3>
    <table class="mini"><thead><tr><th></th><th>Produk</th><th>l×w×h mm</th><th class="num">unit</th></tr></thead>
    <tbody>${rows}</tbody></table></div>
    ${cartonTypesBlock(order)}`;
}

/** The allowed catalog G_c: COLD types when the order holds a cold product (R_c = 1), else AMB types. */
function cartonTypesBlock(order) {
  const cold = order.items.some((i) => i.cold);
  const rows = sortedBy(allowedCartonTypes(order.items, order.cartons), (c) => [-c.volume, c.id]).map((c) =>
    `<tr><td>${c.id}</td><td>${fmtSize(c.inner)} mm</td><td class="num">${litres(c.volume)}</td></tr>`).join('');
  const rule = cold
    ? 'Ada produk berpendingin (R<sub>c</sub> = 1): seluruh produk pelanggan dikemas di kardus COLD.'
    : 'Tidak ada produk berpendingin (R<sub>c</sub> = 0): seluruh produk dikemas di kardus AMB.';
  return `<div class="panel-block"><h3>Kardus yang diizinkan G<sub>c</sub> (volume dalam menurun)</h3>
    <table class="mini"><tbody>${rows}</tbody></table>
    <p class="tiny">${order.note || rule}</p></div>`;
}

const committedEntry = (step) => step.entries.find((e) => e.committed) || step.entries.at(-1);
const orientationIndex = (placement) => (placement.size[0] === placement.item.size[0] ? 0 : 1);

function itemHtml(step, order) {
  const entry = committedEntry(step);
  const rank = order.sorted.findIndex((u) => u.id === step.item.id) + 1;
  const p = products.get(productOf(step.item));
  const [r0, r1] = orientations(step.item.size);
  const placed = step.phase === 'place' && entry.chosen
    ? `<dt>Ditempatkan di</dt><dd>${fmtPoint(entry.chosen.point)} · r=${orientationIndex(entry.chosen)}</dd>` : '';
  return `<div class="panel-block"><h3>Item ${rank} dari ${order.items.length} · ${PHASES[step.phase]}</h3>
    <p><b>${p.name}</b></p>
    <dl class="kv"><dt>Orientasi ${r1 ? 'r=0 / r=1' : 'r=0'}</dt><dd>${fmtSize(r0)}${r1 ? ` / ${fmtSize(r1)}` : ''} mm</dd>
      <dt>Atribut</dt><dd>${step.item.fragile ? 'rapuh' : 'tidak rapuh'} · ${step.item.cold ? 'perlu pendingin' : 'tanpa pendingin'}</dd>${placed}</dl></div>`;
}

function cartonsHtml(o, step) {
  const rows = step.entries.map((e) => {
    let result = '<span class="status status--skip">diperiksa</span>';
    if (step.phase !== 'estimate') {
      result = e.committed ? '<span class="status status--sel">dipilih</span>'
        : e.chosen ? '<span class="status status--pass">layak</span>' : '<span class="status status--fail">tidak muat</span>';
    }
    const bf = o.insertion === 'best' && e.chosen && step.phase !== 'estimate'
      ? ` volume kosong ${litres(e.free)} · susunan ${litres(e.envelope)}` : '';
    return `<tr><td class="nowrap">Kardus ${e.attempt}</td><td>${e.kind.id}${e.opening ? ' (baru)' : ''}</td><td class="text">${result}${bf}</td></tr>`;
  }).join('');
  return `<div class="panel-block"><h3>Kardus yang diperiksa</h3><table class="mini"><tbody>${rows}</tbody></table></div>`;
}

function epTableHtml(o, step) {
  const entry = committedEntry(step);
  const key = CONSTRUCTION_KEYS[o.insertion === 'best' ? 'wall' : o.construction];
  if (step.phase === 'place') {
    const rows = entry.epAfter.slice(0, MAX_EP_ROWS).map((p, i) =>
      `<tr><td>${i + 1}</td><td>${fmtPoint(p)}</td><td>(${key(p).join(',')})</td></tr>`).join('');
    const total = entry.epAfter.length > MAX_EP_ROWS ? ` · ${MAX_EP_ROWS} dari ${entry.epAfter.length}` : '';
    return `<div class="panel-block"><h3>Titik ekstrem baru, urut kunci <span class="nocase">(${keyName(o.insertion === 'best' ? 'wall' : o.construction)})</span>${total}</h3>
      <table class="mini"><thead><tr><th>#</th><th>(x,y,z)</th><th>kunci</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="tiny">Terbentuk dari sisi produk yang baru ditempatkan; menjadi kandidat untuk produk berikutnya.</p></div>`;
  }
  const byPoint = new Map();
  for (const row of entry.rows) {
    const k = row.point.join();
    if (!byPoint.has(k)) byPoint.set(k, []);
    byPoint.get(k).push(row);
  }
  const cell = (row) => {
    if (step.phase === 'estimate') return '<td><span class="status status--skip">?</span></td>';
    if (!row) return '<td>—</td>';
    if (row.status === 'selected') return `<td><span class="status status--sel">${row.score !== null ? `${litres(row.score)} ✓` : 'pilih'}</span></td>`;
    if (row.status === 'feasible') return `<td><span class="status status--pass">${row.score !== null ? litres(row.score) : 'layak'}</span></td>`;
    if (row.status === 'rejected') return `<td><span class="status status--fail">${failedCheck(row)}</span></td>`;
    return '<td><span class="status status--skip">—</span></td>';
  };
  // First MAX_EP_ROWS points, plus the chosen point when it ranks lower (best fit can pick a late point).
  const chosenIndex = step.phase === 'estimate' ? -1
    : entry.epBefore.findIndex((p) => (byPoint.get(p.join()) || []).some((r) => r.status === 'selected'));
  const shown = entry.epBefore.map((p, i) => [p, i]).filter(([, i]) => i < MAX_EP_ROWS || i === chosenIndex);
  const rows = shown.map(([p, i]) => {
    const rs = byPoint.get(p.join()) || [];
    const selected = step.phase !== 'estimate' && rs.some((r) => r.status === 'selected');
    return `<tr class="${selected ? 'is-selected' : ''}"><td>${i + 1}</td><td>${fmtPoint(p)}</td>
      <td>(${key(p).join(',')})</td>${cell(rs[0])}${cell(rs[1])}</tr>`;
  }).join('');
  const total = entry.epBefore.length > shown.length ? ` · ${shown.length} dari ${entry.epBefore.length}` : '';
  const head = {
    estimate: 'Diurutkan menaik menurut kunci; kelayakannya belum diperiksa.',
    plan: o.insertion === 'best' ? 'Semua pasangan dinilai; angka = hasil kali panjang, lebar, dan tinggi susunan setelah penempatan. Nilai terkecil dipilih (✓); jika sama, baris yang lebih atas (z, x, y) didahulukan.' : '',
  }[step.phase];
  return `<div class="panel-block"><h3>Titik ekstrem, urut kunci <span class="nocase">(${keyName(o.insertion === 'best' ? 'wall' : o.construction)})</span>${total}</h3>
    <table class="mini"><thead><tr><th>#</th><th>(x,y,z)</th><th>kunci</th><th>r=0</th><th>r=1</th></tr></thead>
    <tbody>${rows}</tbody></table>${head ? `<p class="tiny">${head}</p>` : ''}</div>`;
}

const failedCheck = (row) => CHECK_ORDER.filter((name) => !row.checks[name]).map((name) => CHECK_LABELS[name].short).join(', ');

/**
 * Feasibility, shown once in the plan phase: the five checks for the chosen pair next to one rejected pair,
 * in the order of the slide "item pemeriksaan kelayakan".
 */
function checksHtml(step) {
  if (step.phase !== 'plan') return '';
  const entry = committedEntry(step);
  const pairs = [['terpilih', entry.rows.find((r) => r.status === 'selected')],
    ['ditolak', entry.rows.find((r) => r.status === 'rejected')]].filter(([, row]) => row);
  if (!pairs.length) return '';
  const orient = (row) => (row.size[0] === entry.item.size[0] ? 0 : 1);
  const head = pairs.map(([label, row]) => `<th>${label}<br>${fmtPoint(row.point)} · r=${orient(row)}</th>`).join('');
  const rows = CHECK_ORDER.map((name) => `<tr><td class="text">${CHECK_LABELS[name].long}</td>${pairs.map(([, row]) =>
    `<td class="${row.checks[name] ? 'ok' : 'bad'}">${row.checks[name] ? 'lolos' : 'gagal'}</td>`).join('')}</tr>`).join('');
  return `<div class="panel-block"><h3>Kelayakan</h3>
    <table class="mini checks-matrix"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function recursionStartHtml(e, o, state) {
  const a = state.attempts.get(e.attempt);
  const used = a.placed.reduce((t, pl) => t + pl.item.volume, 0);
  const next = e.smaller.length
    ? `Isi kardus dikemas ulang dari awal dengan jenis yang volume dalamnya <b>lebih kecil</b>: ${e.smaller.join(', ')}.`
    : 'Tidak ada jenis kardus yang lebih kecil, sehingga kardus ini <b>dipertahankan</b> walaupun di bawah ambang.';
  return `<div class="panel-block"><h3>Rekursi <span class="nocase">η</span> · kardus ${e.attempt} (${a.kind.id})</h3>
    <p class="formula">Pemanfaatan = Σ vol. produk ÷ vol. dalam kardus<br>
      = ${litres(used)} ÷ ${litres(a.kind.volume)} = <b>${percent(e.utilization)}</b></p>
    <p>${percent(e.utilization)} &lt; η = ${etaText(o.eta)} (${percent(o.eta, 0)}). ${next}</p>
    <p class="tiny">η hanya memicu rekursi; η bukan syarat kelayakan. Pengganti diterima bila total volume dalamnya lebih kecil.</p></div>`;
}

function recursionEndHtml(e) {
  return `<div class="panel-block"><h3>Hasil rekursi · kardus ${e.attempt}</h3>
    ${e.accepted
      ? `<p><span class="status status--pass">diterima</span> ${e.trialKinds.join(' + ')} · Σ volume dalam ${litres(e.trialVolume)} &lt; ${litres(e.volume)}.</p>`
      : `<p><span class="status status--fail">ditolak</span> ${e.trialVolume !== null
        ? `Σ volume dalam pengganti ${litres(e.trialVolume)} tidak lebih kecil dari ${litres(e.volume)}.`
        : 'tidak ada susunan dengan jenis lebih kecil yang memuat semua item.'} Susunan lama dipertahankan.</p>`}</div>`;
}
