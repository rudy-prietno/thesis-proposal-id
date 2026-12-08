// Vehicle loading with LIFO (thesis Fig. 3.4, Eq. 3.17–3.21): load the X0 route
// carton by carton, then unload stop by stop through the door at +X.

import { Viewer3D } from '../viewer/viewer3d.js';
import { visitColor, STATUS } from '../viewer/palette.js';
import { Player } from '../widgets/player.js';
import { getStage2 } from './shared-runs.js';
import { CHECK_LABELS, fmtPoint, fmtSize } from './format.js';

const REASONS = { 'door +X': 'pintu +X', 'upper first': 'atas dulu', 'customer visit': 'urutan kunjungan' };

export function mountLifoSim(root, ctx) {
  root.innerHTML = `<div class="sim">
    <div class="sim__view"><div class="view-note"></div><div class="view-legend"></div>
      <div class="busy">Menyiapkan muatan X₀…</div></div>
    <div class="sim__bar"></div>
    <aside class="sim__panel"></aside></div>`;
  const view = root.querySelector('.sim__view');
  const panel = root.querySelector('.sim__panel');
  const note = root.querySelector('.view-note');
  const viewer = new Viewer3D(view, { scale: ctx.scale });
  let player = null;
  let disposed = false;

  getStage2().then(({ x0 }) => {
    if (disposed) return;
    root.querySelector('.busy').remove();
    const load = x0.loads.reduce((a, b) => (a.placements.length >= b.placements.length ? a : b));
    const visits = load.route.slice(1, -1);
    const order = new Map(visits.map((c, i) => [c, i]));
    const n = load.placements.length;
    const byId = new Map(load.placements.map((p) => [p.item.id, p]));
    root.querySelector('.view-legend').innerHTML = `<span><i style="background:${visitColor(0, visits.length)}"></i>dikunjungi pertama</span>
      <span><i style="background:${visitColor(visits.length - 1, visits.length)}"></i>dikunjungi terakhir</span>`;

    const render = (k) => {
      viewer.clear('scene');
      viewer.container('scene', load.vehicle.size, { door: true, label: `${load.vehicle.id} · ${fmtSize(load.vehicle.size)} mm` });
      viewer.axes('scene', load.vehicle.size);
      if (k <= n) {
        load.placements.slice(0, k).forEach((p, i) => drawBox(viewer, p, order, visits.length, i === k - 1, i === k - 1));
        note.textContent = k ? 'Tahap muat: kelompok pelanggan dimuat terbalik dari urutan kunjungan.' : 'Ruang muat kosong, EP awal (0, 0, 0).';
        panel.innerHTML = routeHtml(visits, -1) + (k ? loadingStepHtml(load, k - 1, order) : rulesHtml()) + edgeSummaryHtml(load);
      } else {
        const stop = k - n - 1;
        const gone = new Set(visits.slice(0, stop));
        for (const p of load.placements) {
          if (gone.has(p.item.customer)) continue;
          const leaving = p.item.customer === visits[stop];
          const group = drawBox(viewer, p, order, visits.length, leaving, false);
          if (leaving) viewer.tween('scene', group, 'slide', load.vehicle.size[0] * 0.001 * 0.55, 900);
        }
        note.textContent = `Tahap bongkar: berhenti di ${visits[stop]}. Kardusnya keluar lewat pintu +X tanpa memindahkan kardus lain.`;
        panel.innerHTML = routeHtml(visits, stop) + unloadingStepHtml(load, visits[stop], byId) + edgeSummaryHtml(load);
      }
    };

    player = new Player(root.querySelector('.sim__bar'), {
      count: n + visits.length + 1,
      onChange: render,
      label: (i) => (i <= n ? `muat ${i} / ${n}` : `bongkar ${i - n} / ${visits.length}`),
      interval: 380,
    });
    viewer.frame([0, 0, 0], load.vehicle.size.map((v) => v * 1.1), { direction: [0.85, 0.75, 1] });
  });

  return () => { disposed = true; player?.dispose(); viewer.dispose(); };
}

function drawBox(viewer, p, order, count, highlight, animate) {
  return viewer.box('scene', p.point, p.size, {
    color: visitColor(order.get(p.item.customer), count),
    edge: highlight ? STATUS.accent : 0x17191e,
    edgeOpacity: highlight ? 1 : 0.45,
    animate,
  });
}

function routeHtml(visits, stop) {
  const chips = visits.map((c, i) => `<span class="chip ${i === stop ? 'chip--accent' : i < stop ? 'na' : ''}"
    style="${i < stop ? 'text-decoration:line-through' : ''}">${i + 1}·${c}</span>`).join(' ');
  return `<div class="panel-block"><h3>Rute 0 → … → 0</h3><div style="line-height:1.9">${chips}</div></div>`;
}

function rulesHtml() {
  return `<div class="panel-block"><h3>Aturan pemuatan</h3><ol class="steps small">
    <li>Kelompok pelanggan dimuat <b>terbalik</b> dari urutan kunjungan.</li>
    <li>Di dalam kelompok: non-rapuh → volume luar menurun → ID.</li>
    <li>Penempatan memakai μ yang sama dengan pengemasan (EP + FF/BF); η tidak dipakai.</li>
    <li>Setelah semua kardus tersusun, urutan bongkar disimulasikan (topological sort).</li></ol></div>`;
}

function loadingStepHtml(load, i, order) {
  const p = load.placements[i];
  const step = load.steps[i];
  const rejected = Object.entries(step.rejected).filter(([, n]) => n > 0)
    .map(([name, count]) => `<span>${CHECK_LABELS[name].long}</span><span class="bad">${count}×</span>`).join('');
  return `<div class="panel-block"><h3>Kardus ke-${i + 1} dari ${load.placements.length}</h3><dl class="kv">
    <dt>Kardus</dt><dd>${p.item.id}</dd>
    <dt>Kunjungan ke-</dt><dd>${order.get(p.item.customer) + 1}</dd>
    <dt>Ukuran luar</dt><dd>${fmtSize(p.size)}</dd>
    <dt>Posisi (x,y,z)</dt><dd>${fmtPoint(p.point)}</dd>
    <dt>Rapuh</dt><dd>${p.item.fragile ? 'ya' : 'tidak'}</dd></dl>
    ${rejected ? `<p class="small" style="margin-top:8px">Pasangan (titik, orientasi) yang ditolak sebelum lolos:</p><div class="checks">${rejected}</div>` : ''}</div>`;
}

function unloadingStepHtml(load, customer, byId) {
  const leaving = load.placements.filter((p) => p.item.customer === customer).map((p) => p.item.id);
  const leavingSet = new Set(leaving);
  const blockers = load.edges.filter(([first, second, reason]) => leavingSet.has(first) && reason !== 'customer visit');
  const waits = load.edges.filter(([first, second, reason]) => leavingSet.has(second) && reason !== 'customer visit');
  const rows = blockers.slice(0, 8).map(([a, b, r]) => `<tr><td>${a}</td><td>sebelum</td><td>${b}</td><td>${REASONS[r]}</td></tr>`).join('');
  return `<div class="panel-block"><h3>Bongkar di ${customer}</h3>
    <p class="small">Kardus keluar: ${leaving.join(', ')}</p>
    <p class="small">Prasyarat fisik (kardus lain yang harus keluar lebih dulu): <b>${waits.length ? waits.length + ', semuanya sudah keluar' : 'tidak ada'}</b>.</p>
    ${rows ? `<table class="mini"><thead><tr><th>kardus</th><th></th><th>menghalangi</th><th>alasan</th></tr></thead><tbody>${rows}</tbody></table>
    ${blockers.length > 8 ? `<p class="tiny">+ ${blockers.length - 8} relasi lain.</p>` : ''}` : ''}</div>`;
}

function edgeSummaryHtml(load) {
  const count = (r) => load.edges.filter((e) => e[2] === r).length;
  return `<div class="panel-block"><h3>Graf prioritas bongkar (Pers. 3.18–3.21)</h3><dl class="kv">
    <dt>Urutan kunjungan</dt><dd>${count('customer visit')} relasi</dd>
    <dt>Pintu +X (overlap y,z)</dt><dd>${count('door +X')} relasi</dd>
    <dt>Atas dulu (overlap x,y)</dt><dd>${count('upper first')} relasi</dd>
    <dt>Siklus</dt><dd>${load.unloading.length === load.placements.length ? 'tidak ada → LIFO layak' : 'ada → gagal'}</dd></dl>
    <p class="tiny">Urutan bongkar = topological sort graf ini dengan pemutus seri ID terkecil.</p></div>`;
}
