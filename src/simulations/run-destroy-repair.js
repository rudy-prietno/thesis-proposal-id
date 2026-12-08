// 8.2.4 Run Destroy–Repair: one iteration t of the shared ALNS run (seed 0, H = L = 200 by default); ρ_t and n_t^rem are
// drawn per iteration by the engine.
// Before destroy → after destroy (partial solution) → after repair (candidate), plus the removed customers and the
// candidate summary. Feasibility is checked on the next slide, so the status here is always "belum diperiksa".

import { instanceData } from '../data/instances.js';
import { DESTROY, REPAIR } from '../engine/alns.js';
import { RouteMap } from '../widgets/route-map.js';
import { alnsSession } from './shared-runs.js';
import { mountAlnsToolbar, vehicleFocus } from './alns-toolbar.js';

const count = (routes) => Object.values(routes).reduce((s, r) => s + r.length, 0);
const usedIds = (routes) => Object.keys(routes).filter((v) => routes[v].length);

/** "4 → 3 · MOTO-AMB-02 dilepas" : vehicles used before destroy and in the candidate. */
function fleetChange(before, after) {
  const dropped = before.filter((v) => !after.includes(v));
  const added = after.filter((v) => !before.includes(v));
  const parts = [dropped.length && `${dropped.join(', ')} dilepas`, added.length && `${added.join(', ')} ditambahkan`].filter(Boolean);
  return `${before.length} → ${after.length}${parts.length ? ` · ${parts.join('; ')}` : ' · tetap'}`;
}

const PANELS = [
  ['Sebelum Destroy', 'Solusi saat ini', 'rdr-map--before'],
  ['Setelah Destroy', 'Solusi parsial', 'rdr-map--partial'],
  ['Setelah Repair', 'Solusi kandidat', 'rdr-map--candidate'],
];

export function mountRunDestroyRepair(root) {
  root.innerHTML = `<div class="rdr">
    <p class="rwm-lead">Menjalankan pasangan operator yang telah dipilih melalui Roulette Wheel untuk membentuk alternatif
      penugasan kendaraan dan urutan kunjungan pelanggan.</p>
    <div class="rdr-pair">
      <div class="rdr-op"><span class="label label--accent">Destroy terpilih</span><b data-k="destroy">—</b></div>
      <span class="rdr-plus">+</span>
      <div class="rdr-op"><span class="label label--accent">Repair terpilih</span><b data-k="repair">—</b></div>
      <div class="rdr-iter"><span class="label">Iterasi</span>
        <div><button class="btn" data-step="-1" aria-label="Iterasi sebelumnya">‹</button><b data-k="t">—</b>
          <button class="btn" data-step="1" aria-label="Iterasi berikutnya">›</button></div></div>
    </div>
    <div class="rdr-panels">${PANELS.map(([title, sub, cls], i) => `<section class="rdr-panel">
      <span class="rwm-card__num">0${i + 1}</span><b class="rdr-panel__title">${title}</b><span class="rdr-panel__sub">${sub}</span>
      <div class="rdr-map ${cls}"></div>
      <div class="rdr-panel__foot"><b data-k="n${i}">—</b><span data-k="d${i}"></span></div></section>`).join('')}</div>
    <div class="rdr-legend"><span>Warna garis = kendaraan (lihat tombol Kendaraan dipakai)</span>
      <span><i class="dot dot--out"></i>Pelanggan dilepas</span><span><i class="dot dot--in"></i>Pelanggan disisipkan kembali</span></div>
    <div class="rdr-bottom">
      <section><p class="label label--accent">Hasil Destroy</p><b class="rdr-bottom__title">Pelanggan yang dilepas</b>
        <div class="rdr-chips" data-k="removed"></div><p class="rdr-note" data-k="destroyNote"></p></section>
      <section><p class="label label--accent">Hasil Repair</p><b class="rdr-bottom__title" data-k="repairTitle"></b>
        <dl class="rdr-kv" data-k="repairRows"></dl></section>
      <section class="rdr-next"><div><b data-k="nextTitle"></b><span data-k="nextText"></span></div>
        <span class="rdr-next__arrow">→</span>
        <div class="rdr-next__box"><b>Pemeriksaan kelayakan</b></div></section>
    </div>
  </div>`;

  const $ = (k) => root.querySelector(`[data-k="${k}"]`);
  const hosts = [...root.querySelectorAll('.rdr-map')];
  let maps = [];
  let mapsOf = null;
  let fleetOrder = new Map();
  const buildMaps = (key) => { // one route map per panel, rebuilt when another instance is chosen
    const instance = instanceData(key);
    const fleet = instance.vehicles.map((v) => v.id).sort();
    fleetOrder = new Map(fleet.map((v, i) => [v, i]));
    maps = hosts.map((host, i) => {
      host.innerHTML = '';
      return new RouteMap(host, instance, fleet, { width: 360, height: 300, pad: 16 }); // one colour per vehicle
    });
    mapsOf = key;
  };

  const render = (session) => {
    if (session.params.instance !== mapsOf) buildMaps(session.params.instance);
    const run = session.run;
    if (!run) {
      $('t').textContent = '…';
      return;
    }
    const t = session.iteration;
    const h = run.history[t];
    const total = count(h.routesBefore);
    const partial = count(h.partialRoutes);
    const candidate = h.candidateRoutes ? count(h.candidateRoutes) : partial;
    const reinserted = candidate - partial;
    const failed = h.stage === 'repair_failed';

    $('destroy').textContent = DESTROY[h.destroy];
    $('repair').textContent = REPAIR[h.repair];
    $('t').textContent = String(t);
    const after = h.candidateRoutes ?? h.partialRoutes;
    const usedBefore = usedIds(h.routesBefore);
    const usedAfter = usedIds(after);
    const byFleet = (a, b) => fleetOrder.get(a) - fleetOrder.get(b);
    toolbar.setVehicles([...new Set([...usedBefore, ...usedAfter])].sort(byFleet), (v) => maps[0].color(v));
    // A chosen vehicle: each map shows only its route and the customers it serves before or after this iteration.
    const focus = vehicleFocus();
    const pick = (routes) => (focus ? { [focus]: routes[focus] ?? [] } : routes);
    const only = focus ? [h.routesBefore, h.partialRoutes, after].flatMap((r) => r[focus] ?? []) : null;
    maps[0].draw(pick(h.routesBefore), { only });
    maps[1].draw(pick(h.partialRoutes), { removed: h.removed, only });
    maps[2].draw(pick(after), { only,
      inserted: h.removed.filter((c) => !failed || h.insertions.some((s) => s.customer === c)) });

    $('n0').textContent = `${total} pelanggan`;
    $('d0').textContent = 'Seluruh pelanggan berada dalam rute kendaraan.';
    $('n1').textContent = `${partial} pelanggan`;
    $('d1').textContent = `${h.removed.length} pelanggan dilepas sementara dari rute kendaraan.`;
    $('n2').textContent = `${candidate} pelanggan`;
    $('d2').textContent = failed ? `${total - candidate} pelanggan gagal disisipkan kembali.`
      : `${reinserted} pelanggan disisipkan kembali ke dalam rute.`;

    $('removed').innerHTML = h.removed.map((c) => `<span>${c}</span>`).join('');
    $('destroyNote').textContent = `Tingkat pelepasan ρₜ = ${(100 * h.removalRate).toFixed(1).replace('.', ',')}% (acak 1–10%) → `
      + `nₜʳᵉᵐ = ${h.q}. Solusi parsial memuat ${partial} pelanggan. ${h.removed.length} pelanggan beserta seluruh `
      + 'kardusnya menjadi masukan bagi Repair.';
    $('repairTitle').textContent = failed ? 'Penyisipan kembali tidak lengkap' : 'Solusi kandidat dengan urutan kunjungan baru';
    $('repairRows').innerHTML = `<div><dt>Jumlah pelanggan dalam rute</dt><dd>${candidate}</dd></div>
      <div><dt>Jumlah pelanggan belum ditugaskan</dt><dd>${total - candidate}</dd></div>
      <div><dt>Kendaraan digunakan</dt><dd>${fleetChange(usedBefore.sort(byFleet), usedAfter.sort(byFleet))}</dd></div>
      <div><dt>Status kelayakan</dt><dd>${failed ? 'Ditolak (skor 0)' : 'Belum diperiksa'}</dd></div>`;
    $('nextTitle').textContent = failed ? 'Solusi kandidat gagal dibentuk' : 'Solusi kandidat berhasil dibentuk';
    $('nextText').textContent = failed
      ? 'Ada pelanggan yang tidak dapat disisipkan kembali, sehingga kandidat langsung ditolak.'
      : 'Seluruh pelanggan kembali ditugaskan, tetapi kelayakan pemuatan tiga dimensi dan LIFO masih perlu diperiksa.';
  };

  root.querySelector('.rdr-iter').addEventListener('click', (e) => {
    const step = Number(e.target.closest('button')?.dataset.step);
    if (step) alnsSession.setIteration(alnsSession.iteration + step);
  });
  const toolbar = mountAlnsToolbar(root, { onVehicle: () => render(alnsSession) });
  const off = alnsSession.subscribe(render);
  alnsSession.start(alnsSession.params);
  render(alnsSession);
  return () => { off(); toolbar.dispose(); };
}
