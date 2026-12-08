// 8.2.3 Roulette Wheel — Pers. 3.32, Tabel "Contoh pemilihan operator" (Bab III).
// Slide 1: the mechanism, step by step, on the Destroy group at t = 0 (all weights 1, ξ⁻ = 0,6).
// Slide 2: score categories (Tabel 3.6) and the weight update (Pers. 3.36) that give the t = 1 weights 1 : 1,8 : 1.
// Slide 3: interactive worked example for both groups at t = 0 and t = 1.
import { eq, m } from '../../../src/deck/markup.js';
import { DESTROY, REPAIR } from '../../../src/engine/alns.js';
import { mountRouletteExample, COLORS } from '../../../src/simulations/roulette-example.js';

const dot = (j) => `<i class="rwm-dot" style="background:${COLORS[j]}"></i>`;
const group = (title, names) => `<div class="rwm-group"><b>${title}</b>
  <ul>${names.map((n, j) => `<li>${dot(j)}${n}</li>`).join('')}</ul></div>`;

const FORMULAS = [
  ['Inisialisasi bobot', String.raw`w_{o,0}=1`, 'Menetapkan bobot awal yang sama untuk seluruh operator.'],
  ['Probabilitas', String.raw`p_{j,t}^{g}=\frac{w_{o_j^{g},t}}{\sum_{\ell=1}^{3}w_{o_\ell^{g},t}}`,
    'Menghitung peluang pemilihan setiap operator dalam kelompoknya.'],
  ['Interval kumulatif', String.raw`B_{j,t}^{g}=\sum_{\ell=1}^{j}p_{\ell,t}^{g}`, 'Menentukan batas interval pemilihan setiap operator.'],
  ['Pemilihan operator', String.raw`B_{j-1,t}^{g}\le\xi_t^{g}<B_{j,t}^{g}`,
    'Menentukan operator berdasarkan interval yang memuat bilangan acak.'],
];

const OPS = ['O1', 'O2', 'O3'];
const strip = (selected = -1) => `<div><div class="rwm-strip">${OPS.map((o, j) =>
  `<span class="${j === selected ? 'is-on' : ''}" style="background:${COLORS[j]}">${o}</span>`).join('')}</div>
  <div class="rwm-ticks"><span>0</span><span>1/3</span><span>2/3</span><span>1</span></div></div>`;

const MECHANISM = [
  ['Inisialisasi bobot', `<div class="rwm-cols">${OPS.map((o, j) =>
    `<div><b>1</b><i style="background:${COLORS[j]}"></i><span>${o}</span></div>`).join('')}</div>`,
    ['w₁ = w₂ = w₃ = 1', 'Σw = 1 + 1 + 1'], 'Total bobot = 3'],
  ['Hitung probabilitas', `<div class="rwm-rows">${OPS.map((o, j) =>
    `<span>${o}</span><i style="background:${COLORS[j]}"></i><b>33,33%</b>`).join('')}</div>`,
    ['p₁ = p₂ = p₃ = 1/3', '1 ÷ (1 + 1 + 1)'], '33,33% per operator'],
  ['Tentukan interval', strip(), ['B₁ = 1/3', 'B₂ = 1/3 + 1/3 = 2/3', 'B₃ = 2/3 + 1/3 = 1'], ''],
  ['Pilih operator', `<div class="rwm-pick"><em style="left:60%">ξ = 0,6</em>${strip(1)}</div>`,
    ['B₁ ≤ ξ < B₂', '1/3 ≤ 0,6 < 2/3'], 'Operator 2 terpilih'],
];

// Tabel 3.6 in short form, and the t = 0 → t = 1 example (pair scores ψ₀ = 5, Pers. 3.36).
const SCORES = [
  [5, 'Memperbaiki solusi terbaik yang ditemukan.'],
  [3, 'Memperbaiki solusi saat ini, tetapi tidak memperbaiki solusi terbaik.'],
  [1, 'Diterima meskipun biaya sama atau lebih tinggi daripada solusi saat ini.'],
  [0, 'Solusi kandidat ditolak atau gagal dibentuk.'],
];
const W1 = [1, 1.8, 1];
const P1 = W1.map((w) => w / 3.8);
const pct2 = (v) => `${(v * 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const dec = (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 });
const bar = (share, j) => `<span class="rwp-bar"><i style="width:${share * 100}%;background:${COLORS[j]}"></i></span>`;

export default {
  number: '8.2.3',
  title: 'Roulette Wheel',
  slides: [
    {
      subtitle: 'mekanisme pemilihan operator',
      body: `<div class="rwm">
        <p class="rwm-lead">Memilih satu operator Destroy dan satu operator Repair pada setiap awal iterasi berdasarkan
          probabilitas yang ditentukan oleh bobot masing-masing operator.</p>
        <div class="rwm-groups">
          ${group('Destroy — Pelepasan pelanggan', DESTROY)}
          ${group('Repair — Penyisipan kembali pelanggan', REPAIR)}
        </div>

        <section class="rwm-sec">
          <p class="label label--accent">Mekanisme pemilihan operator</p>
          <div class="rwm-formulas">${FORMULAS.map(([t, f, d], i) => `<div>
            <b>0${i + 1}. ${t}</b><div class="rwm-eq">${eq`${f}`}</div><p>${d}</p></div>`).join('')}
            <ul class="rwm-notation"><li class="rwm-notation__head">Keterangan notasi:</li>
              <li>w = bobot operator</li><li>p = probabilitas</li><li>B = batas kumulatif</li><li>ξ = bilangan acak</li>
              <li>t = iterasi</li><li>j = indeks operator</li><li>g = kelompok Destroy atau Repair.</li></ul></div>
        </section>

        <section class="rwm-sec rwm-sec--fill">
          <p class="rwm-sec__note">Contoh kelompok Destroy · Iterasi awal (t = 0)</p>
          <div class="rwm-four rwm-cards">${MECHANISM.map(([t, art, lines, result], i) => `<div class="rwm-card">
            <span class="rwm-card__num">0${i + 1}</span><b class="rwm-card__title">${t}</b>
            <div class="rwm-card__art">${art}</div>
            <div class="rwm-card__calc">${lines.map((l) => `<span>${l}</span>`).join('')}
              ${result ? `<strong class="${i === 3 ? 'is-pass' : ''}">${result}</strong>` : ''}</div></div>`).join('')}</div>
        </section>

        <div class="rwm-result">
          <div class="rwm-result__box"><span class="label label--accent">Hasil pemilihan</span><b>${DESTROY[1]}</b></div>
          <p>Mekanisme yang sama dilakukan secara terpisah untuk memilih operator Repair.</p>
        </div>
      </div>`,
    },
    {
      subtitle: 'perubahan probabilitas pemilihan operator',
      body: `<div class="rwp">
        <p class="rwm-lead">Probabilitas pemilihan operator pada iterasi berikutnya disesuaikan berdasarkan hasil evaluasi
          operator pada iterasi sebelumnya.</p>
        <div class="rwp-top">
          <section>
            <p class="label label--accent">Pemberian skor — Tabel 3.6</p>
            <table class="rwp-scores"><thead><tr><th>Skor</th><th>Hasil evaluasi solusi kandidat</th></tr></thead>
              <tbody>${SCORES.map(([psi, text]) => `<tr><td>${psi}</td><td>${text}</td></tr>`).join('')}</tbody></table>
            <p class="rwp-note">Operator Destroy dan Repair yang digunakan memperoleh skor yang sama.</p>
          </section>
          <section>
            <p class="label label--accent">Formulasi pembaruan bobot — Persamaan (3.36)</p>
            <div class="rwp-eq">${eq`w_{o,t+1}=\begin{cases}\beta\,w_{o,t}+(1-\beta)\,\psi_t, & o\in\{d_t,r_t\}\\ w_{o,t}, & \text{operator lainnya}\end{cases}`}
              <div class="rwp-beta">${m`\beta=0{,}8`}</div></div>
            <div class="rwp-split"><span style="flex:8">80%</span><span style="flex:2">20%</span></div>
            <div class="rwp-split__legend"><span style="flex:8">Bobot sebelumnya</span><span style="flex:2">Skor terbaru</span></div>
            <p class="rwp-note">Pembaruan hanya dilakukan pada kedua operator yang digunakan. Operator lainnya mempertahankan
              bobot sebelumnya.</p>
          </section>
        </div>

        <section class="rwm-sec rwp-example">
          <p class="label label--accent">Contoh penerapan — dari iterasi 0 ke iterasi 1</p>
          <div class="rwp-cards">
            <div class="rwp-card"><span class="rwm-card__num">01</span><b>Hasil iterasi 0</b>
              <div class="rwp-card__body"><span class="rwp-muted">Operator terpilih</span>
                <strong>${DESTROY[1]}</strong>
                <span>Solusi kandidat memperbaiki solusi terbaik.</span>
                <div class="rwp-math">${eq`\psi_0=5`}</div></div></div>
            <div class="rwp-card"><span class="rwm-card__num">02</span><b>Pembaruan bobot</b>
              <div class="rwp-card__body"><span class="rwp-muted">Bobot awal = 1</span>
                <div class="rwp-math">${eq`\begin{aligned}w_{o,1}&=0{,}8(1)+0{,}2(5)\\&=0{,}8+1\\&=1{,}8\end{aligned}`}</div>
                <span>Operator terpilih memperoleh bobot baru sebesar 1,8.</span></div></div>
            <div class="rwp-card"><span class="rwm-card__num">03</span><b>Bobot iterasi 1</b>
              <div class="rwp-card__body"><span class="rwp-muted">Kelompok Destroy</span>
                ${DESTROY.map((n, j) => `<div class="rwp-row"><span>${n}</span><b>${dec(W1[j])}</b>${bar(W1[j] / 2, j)}</div>`).join('')}
                <div class="rwp-math">${eq`\textstyle\sum w=3{,}8`}</div></div></div>
            <div class="rwp-card"><span class="rwm-card__num">04</span><b>Probabilitas iterasi 1</b>
              <div class="rwp-card__body"><span class="rwp-muted">Kelompok Destroy</span>
                ${DESTROY.map((n, j) => `<div class="rwp-row"><span>${n}</span><b>${dec(W1[j])}/3,8 = ${pct2(P1[j])}</b>${bar(P1[j], j)}</div>`).join('')}</div></div>
          </div>
          <div class="rwp-track"><span>Perubahan bobot dan probabilitas antariterasi</span></div>
        </section>

        <div class="rwp-result">
          <div><span class="label label--accent">Destroy</span><b>${DESTROY[1]}</b>
            <p class="rwp-change">33,33% <span>→</span> <em>${pct2(P1[1])}</em></p></div>
        </div>
      </div>`,
    },
    {
      body: '',
      mount: (el) => mountRouletteExample(el),
    },
  ],
};
