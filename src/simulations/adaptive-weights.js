// 8.2.7 Adaptive Weight Adjustment: iteration t of the shared ALNS run (same t as 8.2.4–8.2.6).
// The score ψ_t updates the weights of the two operators used (Pers. 3.36), the new probabilities follow (Pers. 3.32),
// τ cools by α (Pers. 3.37), and the stopping criteria (H iterations, L without improvement) decide whether t+1 runs.

import { DESTROY, REPAIR, BETA } from '../engine/alns.js';
import { renderMath, tex } from '../deck/markup.js';
import { LineChart } from '../widgets/line-chart.js';
import { alnsSession } from './shared-runs.js';
import { mountAlnsToolbar } from './alns-toolbar.js';
import { COLORS } from './roulette-example.js';
import { percent } from './format.js';

const num = (v, d = 4) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const texNum = (v, d = 4) => num(v, d).replace(',', '{,}');
const probs = (w) => { const s = w.reduce((a, b) => a + b, 0); return w.map((x) => x / s); };
const SCORE_TEXT = {
  5: 'Memperbaiki solusi terbaik', 3: 'Memperbaiki solusi saat ini', 1: 'Diterima, tidak lebih murah', 0: 'Ditolak atau gagal',
};

export function mountAdaptiveWeights(root) {
  root.innerHTML = `<div class="awa">
    <p class="rwm-lead">Memperbarui bobot operator berdasarkan hasil evaluasi untuk menyesuaikan probabilitas pemilihan operator
      pada iterasi berikutnya.</p>
    <div class="eva-steps">
      <div><span>01</span><b>Hasil evaluasi</b><p>Menggunakan skor yang diperoleh pada iterasi sebelumnya.</p></div>
      <div><span>02</span><b>Pembaruan bobot</b><p>Menyesuaikan bobot kedua operator yang digunakan.</p></div>
      <div><span>03</span><b>Pembaruan probabilitas</b><p>Menghitung kembali peluang pemilihan setiap operator.</p></div>
    </div>
    <div class="eva-head"><p class="label label--accent">Pembaruan bobot operator</p>
      <div class="rdr-iter eva-iter"><button class="btn" data-step="-1" aria-label="Iterasi sebelumnya">‹</button>
        <span data-k="iterText">—</span><button class="btn" data-step="1" aria-label="Iterasi berikutnya">›</button></div></div>
    <div class="awa-main">
      <section class="eva-card awa-sum">
        <b class="eva-card__title">Ringkasan pembaruan bobot</b>
        <div class="awa-score"><span>Skor hasil evaluasi · <small data-k="scoreText"></small></span><b data-k="score"></b></div>
        <p class="label label--accent">Formulasi pembaruan (3.36)</p>
        <div class="eva-eq">${tex(String.raw`w_{o,t+1}=\begin{cases}\beta\,w_{o,t}+(1-\beta)\,\psi_t, & o\in\{d_t,r_t\}\\ w_{o,t}, & \text{operator lainnya}\end{cases}`, true)}</div>
        <div class="rwp-split awa-split"><span style="flex:8">80% bobot sebelumnya</span><span style="flex:2">20% skor</span></div>
        <p class="label label--accent">Contoh perhitungan</p>
        <div class="awa-calc" data-k="calc"></div>
        <p class="awa-note">Operator yang tidak digunakan mempertahankan bobot sebelumnya.</p>
      </section>
      <section class="eva-card awa-charts">
        <b class="eva-card__title">Perkembangan bobot operator</b>
        <p class="label label--accent">Destroy</p><div class="awa-chart" data-k="c0"></div>
        <p class="label label--accent">Repair</p><div class="awa-chart" data-k="c1"></div>
        <p class="awa-note">Bobot disesuaikan berdasarkan kinerja operator selama pencarian.<br>Garis putus = iterasi yang ditampilkan.</p>
      </section>
    </div>
    <p class="label label--accent awa-sec">Hasil pembaruan dan kelanjutan iterasi</p>
    <div class="awa-result">
      <div class="eva-res awa-res"><span>Bobot dan probabilitas baru</span><div data-k="weights"></div></div>
      <div class="eva-res awa-res"><span>Parameter penerimaan</span><em>${tex(String.raw`\tau_{t+1}=\alpha\,\tau_t`)}</em>
        <b data-k="tau"></b><small>Memperkecil peluang penerimaan kandidat berbiaya lebih tinggi untuk selisih biaya yang sama.</small></div>
      <div class="eva-res awa-res"><span>Kriteria penghentian</span><dl class="awa-stop" data-k="stop"></dl><b class="awa-go" data-k="go"></b></div>
      <div class="awa-next"><p>Jika kriteria penghentian belum terpenuhi, bobot terbaru digunakan untuk memilih kembali pasangan operator.</p>
        <div class="eva-next"><span>→</span><div><b>Roulette Wheel</b><small>Iterasi berikutnya</small></div></div></div>
    </div>
  </div>`;
  renderMath(root);

  const $ = (k) => root.querySelector(`[data-k="${k}"]`);
  let charts = [];
  let chartRun = null;

  const calcLine = (name, before, after, psi) => `<div class="awa-calc__op"><b>${name}</b>
    ${tex(String.raw`${BETA.toString().replace('.', '{,}')}\,(${texNum(before)})+${(1 - BETA).toFixed(1).replace('.', '{,}')}\,(${psi})`)}
    <span class="awa-calc__res">${num(before)} <i>→</i> <em>${num(after)}</em></span></div>`;

  const render = (session) => {
    const run = session.run;
    if (!run) { $('iterText').textContent = 'menjalankan ALNS…'; return; }
    const t = session.iteration;
    const h = run.history[t];
    const last = t === run.history.length - 1;
    $('iterText').innerHTML = `Iterasi <b>${t}</b> → ${last ? 'berhenti' : `<b>${t + 1}</b>`}`;
    $('score').innerHTML = tex(String.raw`\psi_{${t}}=${h.score}`);
    $('scoreText').textContent = SCORE_TEXT[h.score];
    $('calc').innerHTML = calcLine(DESTROY[h.destroy], h.destroyWeightsBefore[h.destroy], h.destroyWeightsAfter[h.destroy], h.score)
      + calcLine(REPAIR[h.repair], h.repairWeightsBefore[h.repair], h.repairWeightsAfter[h.repair], h.score);

    const pd = probs(h.destroyWeightsAfter);
    const pr = probs(h.repairWeightsAfter);
    $('weights').innerHTML = `<p><b>${DESTROY[h.destroy]}:</b><br>${num(h.destroyWeightsAfter[h.destroy])} · peluang ${percent(pd[h.destroy], 1)}</p>
      <p><b>${REPAIR[h.repair]}:</b><br>${num(h.repairWeightsAfter[h.repair])} · peluang ${percent(pr[h.repair], 1)}</p>
      <small>Dipakai roulette wheel pada iterasi berikutnya.</small>`;
    $('tau').textContent = h.nextTemperature === null ? `${num(h.temperature, 1)} → berhenti`
      : `${num(h.temperature, 1)} → ${num(h.nextTemperature, 1)}`;
    const H = run.params.iterations;
    const L = run.params.stagnation;
    $('stop').innerHTML = `<div><dt>Jumlah iterasi</dt><dd>${t + 1} / ${H}</dd></div>
      <div><dt>Iterasi tanpa perbaikan (ν)</dt><dd>${h.stagnation} / ${L}</dd></div>`;
    $('go').textContent = last ? `Berhenti: ${run.stopReason === 'iteration budget H' ? 'H iterasi tercapai' : 'batas L tanpa perbaikan'}`
      : `Lanjut ke iterasi ${t + 1}`;
    $('go').className = `awa-go ${last ? 'is-stop' : ''}`;
    renderMath(root.querySelector('.awa-main'));
    renderMath(root.querySelector('.awa-result'));

    // Charts last, so their height follows the space left by the text.
    if (chartRun !== run) {
      const make = (host, key, names) => new LineChart(host, {
        height: Math.max(80, Math.min(220, host.clientHeight - 32)), yMin: 0,
        yMax: Math.max(1.2, ...run.history.flatMap((x) => x[key])) * 1.08, yLabel: 'Bobot',
        series: names.map((name, i) => ({ name, color: COLORS[i], values: run.history.map((x) => x[key][i]) })),
      });
      $('c0').innerHTML = '';
      $('c1').innerHTML = '';
      charts = [make($('c0'), 'destroyWeightsAfter', DESTROY), make($('c1'), 'repairWeightsAfter', REPAIR)];
      chartRun = run;
    }
    charts.forEach((c) => c.cursor(t));
  };

  root.querySelector('.eva-iter').addEventListener('click', (e) => {
    const step = Number(e.target.closest('button')?.dataset.step);
    if (step) alnsSession.setIteration(alnsSession.iteration + step);
  });
  const off = alnsSession.subscribe(render);
  alnsSession.start(alnsSession.params);
  render(alnsSession);
  const toolbar = mountAlnsToolbar(root);
  return () => { off(); toolbar.dispose(); };
}
