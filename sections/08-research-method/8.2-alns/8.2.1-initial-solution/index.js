// 8.2.1 Pembentukan solusi awal berbasis EP — Pers. 3.27–3.30, dua strategi konstruksi (draf revisi 7 Des 2026).
import { eq } from '../../../../src/deck/markup.js';
import { mountConstructionSim } from '../../../../src/simulations/construction-sim.js';

const CHECK = `<svg class="alns-ico" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9.5"/><path d="M7.8 12.3l2.8 2.8 5.6-5.8"/></svg>`;

const STEPS = [
  ['Menentukan prioritas pelanggan', 'Pelanggan dengan pilihan kendaraan paling terbatas diproses terlebih dahulu.'],
  ['Mengevaluasi pilihan penyisipan', 'Memeriksa seluruh kendaraan dan posisi kunjungan, termasuk kendaraan yang belum digunakan.'],
  ['Memeriksa kelayakan', 'Memeriksa berat, pendinginan, dan batas jarak. EP kemudian menyusun seluruh kardus dan memeriksa LIFO.'],
  ['Memilih penyisipan terbaik', 'Memilih kendaraan dan posisi kunjungan layak dengan tambahan biaya distribusi terkecil.'],
  ['Menangani kegagalan penyisipan', 'Jika tidak ditemukan pilihan layak, mencoba memindahkan satu pelanggan yang telah dilayani.'],
];

const PRIORITY = [
  ['Pilihan kendaraan', 'Paling sedikit'],
  ['Total volume luar kardus', 'Terbesar'],
  ['Jarak pulang-pergi', 'Terpendek'],
  ['ID pelanggan', 'Terkecil'],
];

const box = (title, text, kind = '') => `<div class="alns-flow__box ${kind}"><b>${title}</b><span>${text}</span></div>`;

export default {
  number: '8.2.1',
  title: 'Pembentukan Solusi Awal Berbasis EP',
  slides: [
    {
      body: `<div class="alns alns--dense">
        <section class="alns-goal">
          <p class="label label--accent">Tujuan</p>
          <p class="alns-goal__text">Membentuk rencana distribusi awal yang mencakup penugasan kendaraan, urutan kunjungan
            pelanggan, dan susunan muatan yang memenuhi seluruh kendala penelitian.</p>
          <div class="alns-flow">
            ${box('Masukan', 'Profil kardus, armada,<br>jarak dan biaya kendaraan')}
            <i class="alns-flow__arrow"></i>
            ${box('Pembentukan solusi awal', 'Dua strategi penyisipan + EP–LIFO', 'is-key')}
            <i class="alns-flow__arrow"></i>
            ${box('Solusi awal X₀', 'Kendaraan, rute,<br>susunan muatan dan biaya', 'is-soft')}
          </div>
        </section>

        <section class="alns-main x0-main">
          <div>
            <p class="label label--accent">Tahapan pembentukan solusi awal</p>
            <ol class="alns-steps">
              ${STEPS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}
            </ol>
          </div>
          <div class="x0-side">
            <div>
              <p class="label label--accent">Urutan prioritas pelanggan</p>
              <table class="x0-prio"><tbody>
                ${PRIORITY.map(([k, v], i) => `<tr><td>${i + 1}</td><td>${k}</td><td>${v}</td></tr>`).join('')}
              </tbody></table>
              <p class="x0-note">Kriteria berikutnya digunakan apabila nilai kriteria sebelumnya sama.</p>
            </div>
            <div class="x0-eqs">
              <div>
                <p class="label label--accent">Kriteria pemilihan penyisipan</p>
                ${eq`(k^*,s^*)=\operatorname*{arg\,min}_{(k,s)\in\mathcal I_c(X)}\,\bigl(\Delta F_{k,s,c},\Delta D_{k,s,c},k,s\bigr)`}
                <p class="x0-note">Prioritas pemilihan: tambahan biaya terkecil, tambahan jarak terkecil, ID kendaraan
                  terkecil, kemudian posisi kunjungan paling awal.</p>
              </div>
              <div>
                <p class="label label--accent">Total biaya solusi awal</p>
                ${eq`F(X_0)=\textstyle\sum_{k\in K_{\mathrm{pakai}}}\big(c_{k1}+c_{k2}D(R_k)\big)`}
                <p class="x0-note">Total biaya tetap dan biaya perjalanan dari seluruh kendaraan yang digunakan.</p>
              </div>
            </div>
          </div>
        </section>

        <section class="alns-note">${CHECK}
          <div><b>Dua strategi konstruksi dan penetapan solusi awal</b>
            <span>Dijalankan dua kali: <strong>strategi pertama</strong> dengan seluruh armada, <strong>strategi kedua</strong> memprioritaskan
              kendaraan bervolume lebih besar (sepeda motor hanya jika tidak ada yang lebih besar layak). X₀ = rencana lengkap berbiaya
              terendah (seri: strategi pertama), lalu diperiksa independen.</span></div>
        </section>
      </div>`,
    },
    {
      layout: 'sim',
      body: '',
      mount: (el, ctx) => mountConstructionSim(el, ctx),
    },
  ],
};
