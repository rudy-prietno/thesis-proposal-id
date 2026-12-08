// 8.2.6 Evaluasi dan penerimaan solusi: iteration t of the shared ALNS run (same t as 8.2.4–8.2.5).
// Left: F(X_t), F(X*_t), F(X̃_t), Δ_t and the SA rule (Pers. 3.34). Middle: cost history with the cursor at t.
// Right: an acceptance simulator — Δ, the iteration that sets τ (τ_t = τ₀·α^t, Pers. 3.31 and 3.37) and ξ can be moved
// to show when a more expensive candidate is still accepted. Bottom: decision, X_{t+1}, X*_{t+1} and ψ_t (Tabel 3.6).

import { renderMath, tex } from '../deck/markup.js';
import { LineChart } from '../widgets/line-chart.js';
import { alnsSession } from './shared-runs.js';
import { mountAlnsToolbar } from './alns-toolbar.js';
import { fixed, percent, rupiah } from './format.js';

const TOL = 1e-6;
const num = (v, d = 2) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const texNum = (v) => num(v).replace(',', '{,}');

/** Score ψ for a decision (Tabel 3.6, checked in order). */
const scoreOf = (accepted, candidate, current, best) =>
  (!accepted ? 0 : candidate < best - TOL ? 5 : candidate < current - TOL ? 3 : 1);
const SCORE_TEXT = {
  5: 'Memperbaiki solusi terbaik.', 3: 'Memperbaiki solusi saat ini saja.',
  1: 'Diterima walau tidak lebih murah.', 0: 'Kandidat ditolak.',
};

export function mountEvaluationAcceptance(root) {
  root.innerHTML = `<div class="eva">
    <p class="rwm-lead">Mengevaluasi biaya solusi kandidat yang telah memenuhi seluruh kendala untuk menentukan penerimaan
      dan pembaruan solusi.</p>
    <div class="eva-steps">
      <div><span>01</span><b>Evaluasi biaya</b><p>Membandingkan biaya kandidat dengan solusi saat ini.</p></div>
      <div><span>02</span><b>Keputusan penerimaan</b><p>Menentukan penerimaan berdasarkan Simulated Annealing.</p></div>
      <div><span>03</span><b>Pembaruan solusi</b><p>Memperbarui solusi saat ini, solusi terbaik, dan skor operator.</p></div>
    </div>
    <div class="eva-head"><p class="label label--accent">Evaluasi solusi kandidat</p>
      <div class="rdr-iter eva-iter"><button class="btn" data-step="-1" aria-label="Iterasi sebelumnya">‹</button>
        <span data-k="iterText">—</span><button class="btn" data-step="1" aria-label="Iterasi berikutnya">›</button></div></div>
    <div class="eva-main">
      <section class="eva-card">
        <b class="eva-card__title">Ringkasan evaluasi</b>
        <dl class="eva-costs" data-k="costs"></dl>
        <p class="label label--accent">Selisih biaya</p><div class="eva-eq" data-k="delta"></div>
        <p class="label label--accent">Aturan penerimaan (3.34)</p>
        <div class="eva-eq">${tex(String.raw`P_t^{\mathrm{acc}}=\begin{cases}1, & \Delta_t\le 0\\ \exp(-\Delta_t/\tau_t), & \Delta_t>0\end{cases}`, true)}</div>
        <div class="eva-eq eva-eq--num" data-k="probNum"></div>
        <dl class="eva-kv" data-k="prob"></dl>
      </section>
      <section class="eva-card">
        <b class="eva-card__title">Perkembangan biaya distribusi</b>
        <span class="eva-card__sub" data-k="chartSub"></span>
        <div class="eva-chart" data-k="chart"></div>
        <div class="eva-gain" data-k="gain"></div>
      </section>
      <section class="eva-card eva-sim">
        <b class="eva-card__title">Simulasi penerimaan</b>
        <span class="eva-card__sub">Geser nilai untuk melihat kapan kandidat diterima.</span>
        <label class="eva-slider"><span>Selisih biaya Δ<sub>t</sub></span><b data-k="simDelta"></b>
          <input type="range" name="delta" min="-0.03" max="0.08" step="0.0005"></label>
        <label class="eva-slider"><span>Iterasi untuk τ (pendinginan)</span><b data-k="simTau"></b>
          <input type="range" name="tau" min="0" step="1"></label>
        <label class="eva-slider"><span>Bilangan acak ξ</span><b data-k="simXi"></b>
          <input type="range" name="xi" min="0" max="0.999" step="0.001"></label>
        <div class="eva-bar" data-k="bar"><i></i><em></em></div>
        <div class="eva-sim__out" data-k="simOut"></div>
        <p class="eva-sim__why" data-k="simWhy"></p>
        <button class="btn eva-reset" type="button">Pakai nilai iterasi ini</button>
      </section>
    </div>
    <div class="eva-result">
      <div class="eva-verdict" data-k="verdict"></div>
      <div class="eva-res"><span>Solusi saat ini</span><em>${tex(String.raw`F(X_{t+1})`)}</em><b data-k="nextCurrent"></b><small data-k="nextCurrentNote"></small></div>
      <div class="eva-res"><span>Solusi terbaik</span><em>${tex(String.raw`F(X^{\star}_{t+1})`)}</em><b data-k="nextBest"></b><small data-k="nextBestNote"></small></div>
      <div class="eva-res"><span>Skor operator</span><em>${tex(String.raw`\psi_t`)}</em><b data-k="score"></b><small data-k="scoreNote"></small></div>
      <div class="eva-next"><span>→</span><div><b>Adaptive Weight Adjustment</b><small>Skor memperbarui bobot kedua operator.</small></div></div>
    </div>
  </div>`;
  renderMath(root);

  const $ = (k) => root.querySelector(`[data-k="${k}"]`);
  const inputs = Object.fromEntries([...root.querySelectorAll('.eva-sim input')].map((i) => [i.name, i]));
  let chart = null;
  let chartRun = null;
  const sim = { delta: 0, tauT: 0, xi: 0.5 };
  let current = null; // history entry being shown

  const tau0 = (run) => run.history[0].temperature;
  const tauAt = (run, t) => tau0(run) * 0.01 ** (t / Math.max(1, run.history.length - 1));

  const resetSim = (run, h) => {
    const ref = h.currentCostBefore;
    sim.delta = h.delta === null ? 0.01 : h.delta / ref;
    sim.tauT = h.iteration;
    sim.xi = h.draw ?? 0.5;
    inputs.tau.max = String(run.history.length - 1);
  };

  const renderSim = (run, h) => {
    const ref = h.currentCostBefore;
    const delta = sim.delta * ref;
    const tau = tauAt(run, sim.tauT);
    const worse = delta > TOL;
    const p = worse ? Math.exp(-delta / tau) : 1;
    const accepted = !worse || sim.xi < p;
    const cand = ref + delta;
    const score = scoreOf(accepted, cand, ref, h.bestCostBefore);
    inputs.delta.value = String(sim.delta);
    inputs.tau.value = String(sim.tauT);
    inputs.xi.value = String(sim.xi);
    $('simDelta').textContent = `${delta >= 0 ? '+' : '−'}${rupiah(Math.abs(delta), 0)} (${sim.delta >= 0 ? '+' : '−'}${percent(Math.abs(sim.delta), 1)})`;
    $('simTau').textContent = `t = ${sim.tauT} · τ = ${num(tau, 0)}`;
    $('simXi').textContent = worse ? fixed(sim.xi, 3) : 'tidak diperlukan';
    inputs.xi.disabled = !worse;
    const bar = $('bar');
    bar.querySelector('i').style.width = `${p * 100}%`;
    bar.querySelector('em').style.left = `${sim.xi * 100}%`;
    bar.querySelector('em').hidden = !worse;
    $('simOut').innerHTML = `<div><span>P<sup>acc</sup></span><b>${worse ? percent(p, 1) : '100%'}</b></div>
      <div><span>Keputusan</span><b class="${accepted ? 'is-ok' : 'is-bad'}">${accepted ? 'Diterima' : 'Ditolak'}</b></div>
      <div><span>Skor ψ</span><b>${score}</b></div>`;
    $('simWhy').innerHTML = !worse
      ? `Δ ≤ 0: kandidat tidak lebih mahal, sehingga selalu diterima${score === 5 ? ' dan menjadi solusi terbaik baru' : ''}.`
      : `Kandidat lebih mahal ${rupiah(delta, 0)}. Peluang diterima exp(−Δ/τ) = ${percent(p, 1)}; `
        + `ξ = ${fixed(sim.xi, 3)} ${accepted ? '<' : '≥'} P, sehingga ${accepted ? 'diterima (skor 1)' : 'ditolak (skor 0)'}. `
        + 'Semakin besar t, τ makin kecil dan kandidat mahal makin jarang diterima.';
  };

  const render = (session) => {
    const run = session.run;
    if (!run) { $('iterText').textContent = 'menjalankan ALNS…'; return; }
    const t = session.iteration;
    const h = run.history[t];
    const n = run.history.length;
    $('iterText').innerHTML = `Iterasi <b>${t}</b> dari ${n} iterasi (0–${n - 1})`;

    const ok = h.candidateCost !== null;
    $('costs').innerHTML = `<div><dt>Solusi saat ini ${tex('F(X_t)')}</dt><dd>${rupiah(h.currentCostBefore, 2)}</dd></div>
      <div><dt>Solusi terbaik sebelumnya ${tex(String.raw`F(X_t^{\star})`)}</dt><dd>${rupiah(h.bestCostBefore, 2)}</dd></div>
      <div><dt>Solusi kandidat ${tex(String.raw`F(\widetilde X_t)`)}</dt><dd><b>${ok ? rupiah(h.candidateCost, 2) : 'tidak dihitung'}</b></dd></div>`;
    $('delta').innerHTML = ok
      ? tex(String.raw`\begin{aligned}\Delta_t&=F(\widetilde X_t)-F(X_t)\\&=${h.delta < 0 ? '-' : ''}${texNum(Math.abs(h.delta))}\end{aligned}`, true)
      : '<p class="eva-muted">Kandidat gagal pemeriksaan kelayakan, sehingga biayanya tidak dihitung.</p>';
    // The rule with this iteration's numbers substituted.
    const ratio = ok ? h.delta / h.temperature : 0;
    $('probNum').innerHTML = !ok ? '<p class="eva-muted">Tidak ada Δ: kandidat ditolak sebelum evaluasi biaya, sehingga P = 0.</p>'
      : h.delta <= TOL ? tex(String.raw`\Delta_t=${h.delta < 0 ? '-' : ''}${texNum(Math.abs(h.delta))}\le 0\;\Rightarrow\;P_t^{\mathrm{acc}}=1`, true)
      : tex(String.raw`\begin{aligned}P_t^{\mathrm{acc}}&=\exp\!\left(-\dfrac{${texNum(h.delta)}}{${texNum(h.temperature)}}\right)\\&=\exp(-${num(ratio, 4).replace(',', '{,}')})=${num(h.probability, 4).replace(',', '{,}')}\end{aligned}`, true);
    $('prob').innerHTML = `<div><dt>τ<sub>t</sub></dt><dd>${num(h.temperature, 2)}</dd></div>
      <div><dt>Probabilitas penerimaan</dt><dd>${ok ? percent(h.probability, 1) : '—'}</dd></div>
      <div><dt>Bilangan acak ξ</dt><dd>${h.draw === null ? 'Tidak diperlukan' : fixed(h.draw, 3)}</dd></div>`;

    $('chartSub').textContent = `Riwayat pencarian ALNS · ${n} iterasi · garis putus = iterasi ${t}`;
    const gain = ok ? h.currentCostBefore - h.candidateCost : null;
    $('gain').innerHTML = `<div><span>Perubahan biaya pada iterasi ${t}</span><b class="${gain > 0 ? 'is-ok' : ''}">${gain === null ? '—'
      : `${gain > 0 ? '−' : '+'}${rupiah(Math.abs(gain), 2)}`}</b></div>
      <div><span>Terhadap solusi saat ini</span><b class="${gain > 0 ? 'is-ok' : ''}">${gain === null ? '—'
      : `${gain > 0 ? '−' : '+'}${percent(Math.abs(gain) / h.currentCostBefore, 2)}`}</b></div>`;

    const why = !ok ? 'Kandidat gagal pemeriksaan kelayakan, sehingga solusi saat ini dipertahankan.'
      : h.score === 5 ? 'Biaya kandidat lebih rendah daripada solusi saat ini dan solusi terbaik sebelumnya, sehingga kedua solusi diperbarui.'
      : h.score === 3 ? 'Biaya kandidat lebih rendah daripada solusi saat ini, tetapi tidak lebih rendah daripada solusi terbaik.'
      : h.accepted && h.delta <= TOL ? 'Biaya kandidat sama dengan solusi saat ini, sehingga diterima.'
      : h.accepted ? 'Kandidat lebih mahal, tetapi ξ < P<sup>acc</sup>, sehingga tetap diterima.'
      : 'Kandidat lebih mahal dan ξ ≥ P<sup>acc</sup>, sehingga ditolak.';
    $('verdict').className = `eva-verdict ${h.accepted ? 'is-ok' : 'is-bad'}`;
    $('verdict').innerHTML = `<b>${h.accepted ? 'Kandidat diterima' : 'Kandidat ditolak'}</b><span>${why}</span>`;
    $('nextCurrent').textContent = rupiah(h.currentCost, 2);
    $('nextCurrentNote').textContent = h.accepted ? 'Digantikan oleh solusi kandidat.' : 'Solusi saat ini dipertahankan.';
    $('nextBest').textContent = rupiah(h.bestCost, 2);
    $('nextBest').className = h.score === 5 ? 'is-ok' : '';
    $('nextBestNote').textContent = h.score === 5 ? 'Solusi terbaik diperbarui.' : 'Solusi terbaik tetap.';
    $('score').textContent = String(h.score);
    $('scoreNote').textContent = SCORE_TEXT[h.score];

    if (current !== h) { current = h; resetSim(run, h); }
    renderSim(run, h);
    renderMath(root.querySelector('.eva-main'));
    // Chart last: its height follows the space left once every text above and below is in place.
    if (chartRun !== run) {
      const host = $('chart');
      host.innerHTML = '';
      const cap = Math.max(run.initialCost, ...run.history.map((x) => x.currentCost)) * 1.01;
      const lo = Math.min(...run.history.map((x) => x.bestCost)) * 0.998;
      chart = new LineChart(host, {
        height: Math.max(140, Math.min(320, host.clientHeight - 30)), yMin: lo, yMax: cap, yLabel: 'Biaya (Rp)',
        series: [
          { name: 'Solusi saat ini', color: '#2b5d7c', values: run.history.map((x) => x.currentCost) },
          { name: 'Solusi terbaik', color: '#b8461b', values: run.history.map((x) => x.bestCost) },
          { name: 'Kandidat layak', color: '#9a9890', values: run.history.map((x) => (x.candidateCost === null ? null : Math.min(x.candidateCost, cap))), dots: true },
        ],
      });
      chartRun = run;
    }
    chart.cursor(t);
  };

  root.querySelector('.eva-iter').addEventListener('click', (e) => {
    const step = Number(e.target.closest('button')?.dataset.step);
    if (step) alnsSession.setIteration(alnsSession.iteration + step);
  });
  root.querySelector('.eva-sim').addEventListener('input', (e) => {
    if (!alnsSession.run || !current) return;
    if (e.target.name === 'delta') sim.delta = Number(e.target.value);
    if (e.target.name === 'tau') sim.tauT = Number(e.target.value);
    if (e.target.name === 'xi') sim.xi = Number(e.target.value);
    renderSim(alnsSession.run, current);
  });
  root.querySelector('.eva-reset').addEventListener('click', () => {
    if (!alnsSession.run || !current) return;
    resetSim(alnsSession.run, current);
    renderSim(alnsSession.run, current);
  });
  const off = alnsSession.subscribe(render);
  alnsSession.start(alnsSession.params);
  render(alnsSession);
  const toolbar = mountAlnsToolbar(root);
  return () => { off(); toolbar.dispose(); };
}
