// 8.2.5 Pemeriksaan kelayakan solusi: the candidate X̃_t of the shared ALNS run (same iteration t as 8.2.4) is checked
// in order: completeness → vehicles and routes → EP loading of the changed routes (geometry, support, fragility, LIFO).
// Each constraint row shows Memenuhi / Tidak terpenuhi / Tidak diperiksa, derived from the stage and errors the engine
// recorded for that iteration. The route screening (payload, reefer, distance T_k) is one combined check in the engine,
// so a screening failure marks those three rows together.

import { Viewer3D } from '../viewer/viewer3d.js';
import { visitColor, STATUS } from '../viewer/palette.js';
import { alnsSession } from './shared-runs.js';
import { mountAlnsToolbar, vehicleFocus } from './alns-toolbar.js';

const OK = 'ok';
const BAD = 'bad';
const SKIP = 'skip';
const STATUS_TEXT = { [OK]: 'Memenuhi', [BAD]: 'Tidak terpenuhi', [SKIP]: 'Tidak diperiksa' };
const ICON = {
  [OK]: '<path d="M7.8 12.3l2.8 2.8 5.6-5.8"/>',
  [BAD]: '<path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
  [SKIP]: '<path d="M8 12h8"/>',
};
const icon = (s, cls = 'ck-ico') => `<svg class="${cls} ${cls}--${s}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/>${ICON[s]}</svg>`;

const ROWS = [
  ['complete', 'Kelengkapan pelayanan'],
  ['inventory', 'Ketersediaan kendaraan'],
  ['payload', 'Kapasitas berat'],
  ['reefer', 'Kesesuaian pendinginan'],
  ['distance', 'Batas jarak tempuh'],
  ['boundary', 'Batas dimensi ruang muat'],
  ['orientation', 'Orientasi kardus'],
  ['non_overlap', 'Tidak tumpang tindih'],
  ['full_support', 'Penopang penuh (100%)'],
  ['fragility', 'Kerapuhan'],
  ['lifo', 'Pembongkaran LIFO'],
];
const EP_CHECKS = ['boundary', 'orientation', 'non_overlap', 'full_support', 'fragility'];

/** Status of every constraint row for one history entry. */
function statuses(h) {
  const s = Object.fromEntries(ROWS.map(([k]) => [k, SKIP]));
  const has = (text) => h.errors.some((e) => e.includes(text));
  if (h.stage === 'repair_failed') {
    s.complete = BAD;
    return s;
  }
  s.complete = has('every customer exactly once') ? BAD : OK;
  s.inventory = has('outside the inventory') ? BAD : OK;
  const screened = has('screening failed') ? BAD : OK;
  s.payload = screened; s.reefer = screened; s.distance = screened;
  if (h.stage === 'route_check_failed') return s;

  const failed = h.candidateLoads.find((l) => l.failed);
  for (const k of EP_CHECKS) s[k] = failed && failed.failed.rejected[k] > 0 ? BAD : OK;
  // Payload and reefer are also re-checked inside the vehicle loading.
  if (h.candidateLoads.some((l) => l.errors.some((e) => e.includes('payload')))) s.payload = BAD;
  if (h.candidateLoads.some((l) => l.errors.some((e) => e.includes('reefer')))) s.reefer = BAD;
  s.lifo = failed ? SKIP : h.candidateLoads.some((l) => l.errors.some((e) => e.includes('LIFO'))) ? BAD : OK;
  return s;
}

const CARDS = [
  ['Kelengkapan pelayanan', ['Seluruh pelanggan berhasil disisipkan kembali.', 'Setiap pelanggan dilayani tepat satu kali oleh satu kendaraan.']],
  ['Kelayakan kendaraan dan rute', ['Ketersediaan kendaraan dan kapasitas berat.', 'Kesesuaian pendinginan dan batas jarak tempuh.',
    'Rute berangkat dan kembali ke depot.']],
  ['Kelayakan pemuatan 3D', ['Penyusunan kembali seluruh kardus pada rute yang berubah menggunakan EP.',
    'Pemeriksaan geometri, penopang, kerapuhan, dan LIFO.']],
];

export function mountCheckCandidate(root, ctx) {
  root.innerHTML = `<div class="ckc">
    <p class="rwm-lead">Memastikan solusi kandidat hasil Destroy–Repair memenuhi seluruh kendala penelitian sebelum dievaluasi
      berdasarkan total biaya distribusi.</p>
    <div class="ckc-cards">${CARDS.map(([title, items], i) => `<section class="ckc-card"><span class="rwm-card__num">0${i + 1}</span>
      <b>${title}</b><ul>${items.map((t) => `<li>${icon(OK, 'ckc-bullet')}<span>${t}</span></li>`).join('')}</ul></section>`).join('')}</div>
    <div class="ckc-main">
      <section class="ckc-view">
        <div class="ckc-meta">
          <div><span class="label">Kendaraan dengan rute berubah</span><b data-k="vehicle">—</b></div>
          <div><span class="label">Jumlah pelanggan</span><b data-k="customers">—</b></div>
          <div class="rdr-iter"><span class="label">Iterasi</span><div><button class="btn" data-step="-1" aria-label="Iterasi sebelumnya">‹</button>
            <b data-k="t">—</b><button class="btn" data-step="1" aria-label="Iterasi berikutnya">›</button></div></div>
        </div>
        <div class="sim__view ckc-3d"><span class="ckc-3d__label">Pemuatan kardus dalam kendaraan</span></div>
        <p class="ckc-note" data-k="note"></p>
      </section>
      <section class="ckc-result">
        <p class="label label--accent">Hasil pemeriksaan</p>
        <table class="ckc-table"><thead><tr><th>Kendala</th><th>Status</th></tr></thead><tbody data-k="rows"></tbody></table>
        <div class="ckc-verdict" data-k="verdict"></div>
      </section>
    </div>
    <div class="ckc-flow" data-k="flow">
      <span class="label label--accent">Keputusan pemeriksaan</span>
      <div class="ckc-flow__box"><b>Solusi kandidat</b><span>Hasil Destroy–Repair</span></div><i class="ckc-flow__arrow"></i>
      <svg class="ckc-flow__diamond" viewBox="0 0 270 54" aria-label="Memenuhi seluruh kendala?"><polygon points="2,27 135,2 268,27 135,52"/><text x="135" y="31.5" text-anchor="middle">Memenuhi seluruh kendala?</text></svg>
      <div class="ckc-flow__branches">
        <div class="ckc-flow__branch" data-branch="yes"><em>Ya</em><i class="ckc-flow__arrow"></i>
          <div class="ckc-flow__box is-yes"><b>Evaluasi biaya</b><span>Lanjut ke tahap berikutnya</span></div></div>
        <div class="ckc-flow__branch" data-branch="no"><em>Tidak</em><i class="ckc-flow__arrow"></i>
          <div class="ckc-flow__box is-no"><b>Kandidat ditolak</b><span>Solusi saat ini dipertahankan</span></div></div>
      </div>
    </div>
  </div>`;

  const $ = (k) => root.querySelector(`[data-k="${k}"]`);
  const viewer = new Viewer3D(root.querySelector('.ckc-3d'), { scale: ctx.scale });

  let framed = null;
  const draw = (h, loads) => {
    viewer.clear('scene');
    let x = 0; let maxY = 0; let maxZ = 0;
    const changed = new Set(h.changed);
    for (const load of loads) {
      const visits = load.route.slice(1, -1);
      const order = new Map(visits.map((c, i) => [c, i]));
      const offset = [x, 0, 0];
      const kept = !changed.has(load.vehicle.id); // route unchanged: load kept from X_t, drawn faded
      viewer.container('scene', load.vehicle.size, { offset, door: load.vehicle.size[0] > 1000, label: kept ? `${load.vehicle.id} · tetap` : load.vehicle.id,
        color: load.errors.length ? STATUS.fail : 0x17191e });
      for (const p of load.placements) {
        viewer.box('scene', p.point, p.size, { offset, color: visitColor(order.get(p.item.customer), visits.length),
          ...(kept ? { opacity: 0.25 } : {}) });
      }
      if (load.failed) {
        const b = load.failed.box.size;
        viewer.box('scene', [load.vehicle.size[0] + 120, 0, 0], b, { offset, color: '#a8322b', opacity: 0.35, edge: STATUS.fail, edgeOpacity: 1 });
        viewer.label('scene', [load.vehicle.size[0] + 120, 0, b[2] + 60], `${load.failed.box.id} tidak dapat ditempatkan`, 'tag', { offset });
      }
      // small motorcycle boxes get extra room so their labels do not overlap
      x += Math.max(load.vehicle.size[0] + (load.failed ? 900 : 400), 2300);
      maxY = Math.max(maxY, load.vehicle.size[1]);
      maxZ = Math.max(maxZ, load.vehicle.size[2]);
    }
    const key = `${h.iteration}|${loads.map((l) => l.vehicle.id).join()}`;
    if (loads.length && framed !== key) {
      viewer.frame([0, 0, 0], [x - 300, maxY, maxZ], { direction: [0.6, 0.8, 1] });
      framed = key;
    }
  };

  const render = (session) => {
    const run = session.run;
    if (!run) { $('t').textContent = '…'; return; }
    const t = session.iteration;
    const h = run.history[t];
    $('t').textContent = String(t);
    const changed = h.changed.length ? h.changed : Object.keys(h.candidateRoutes ?? {}).filter((v) => h.candidateRoutes[v].length);
    $('vehicle').textContent = changed.join(', ') || '—';
    $('customers').textContent = `${changed.reduce((n, v) => n + (h.candidateRoutes?.[v]?.length ?? 0), 0)} pelanggan`;
    const usedNow = (routes) => Object.keys(routes ?? {}).filter((v) => routes[v].length);
    const order = new Map([...Object.keys(h.routesBefore), ...Object.keys(h.candidateRoutes ?? {})].sort().map((v, i) => [v, i]));
    toolbar.setVehicles([...new Set([...usedNow(h.routesBefore), ...usedNow(h.candidateRoutes)])]
      .sort((a, b) => order.get(a) - order.get(b)));
    const focus = vehicleFocus();
    const all = h.candidateAllLoads ?? h.candidateLoads;
    const loads = focus ? all.filter((l) => l.vehicle.id === focus) : all;
    draw(h, loads);
    $('note').textContent = !h.candidateLoads.length
      ? 'EP tidak dijalankan karena kandidat gagal sebelum pemeriksaan pemuatan.'
      : focus && !loads.length
        ? `${focus} tidak dipakai lagi pada solusi kandidat; pelanggannya dipindah ke kendaraan lain.`
        : focus && !h.changed.includes(focus)
          ? `Rute ${focus} tidak berubah, sehingga muatannya sama dengan solusi saat ini (tidak disusun ulang).`
          : 'EP menyusun ulang kardus pada rute yang berubah; kendaraan pudar (· tetap) rutenya tidak berubah. '
            + 'Warna: urutan kunjungan.';

    const s = statuses(h);
    const failedLoad = h.candidateLoads.find((l) => l.failed);
    // For a box EP could not place: how many (point, orientation) pairs each check rejected.
    const rejected = (k) => (failedLoad && EP_CHECKS.includes(k) && s[k] === BAD ? ` · ${failedLoad.failed.rejected[k]} posisi` : '');
    $('rows').innerHTML = ROWS.map(([k, label]) => `<tr class="is-${s[k]}"><td>${label}</td>
      <td>${icon(s[k])}<span>${STATUS_TEXT[s[k]]}${rejected(k)}</span></td></tr>`).join('');
    const ok = h.stage === 'feasible';
    const reason = h.stage === 'repair_failed' ? 'Ada pelanggan yang tidak dapat disisipkan kembali.'
      : h.stage === 'route_check_failed' ? 'Rute kandidat tidak lolos pemeriksaan kendaraan dan rute.'
      : failedLoad ? `EP tidak menemukan posisi yang memenuhi seluruh pemeriksaan untuk kardus ${failedLoad.failed.box.id}.`
      : 'Urutan pembongkaran melanggar LIFO.';
    $('verdict').innerHTML = `${icon(ok ? OK : BAD, 'ckc-verdict__ico')}<div><b>${ok ? 'Solusi kandidat layak' : 'Solusi kandidat tidak layak'}</b>
      <span>${ok ? 'Seluruh pemeriksaan berhasil.' : `${reason} Kandidat diberi skor 0.`}</span></div>`;
    $('verdict').className = `ckc-verdict ${ok ? 'is-ok' : 'is-bad'}`;
    $('flow').querySelector('[data-branch="yes"]').classList.toggle('is-on', ok);
    $('flow').querySelector('[data-branch="no"]').classList.toggle('is-on', !ok);
  };

  root.querySelector('.rdr-iter').addEventListener('click', (e) => {
    const step = Number(e.target.closest('button')?.dataset.step);
    if (step) alnsSession.setIteration(alnsSession.iteration + step);
  });
  const toolbar = mountAlnsToolbar(root, { onVehicle: () => render(alnsSession) });
  const off = alnsSession.subscribe(render);
  alnsSession.start(alnsSession.params);
  render(alnsSession);
  return () => { off(); toolbar.dispose(); viewer.dispose(); };
}
