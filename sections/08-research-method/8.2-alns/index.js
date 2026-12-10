// 8.2 ALNS — purpose, one iteration, main parameters and stopping criteria (Bab III §3.3.4, Gambar 3.5).

const CHECK = `<svg class="alns-ico" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9.5"/><path d="M7.8 12.3l2.8 2.8 5.6-5.8"/></svg>`;
const INFO = `<svg class="alns-ico alns-ico--info" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="0.6"/></svg>`;

const STEPS = [
  ['Pemilihan operator', 'Memilih satu operator Destroy dan satu operator Repair menggunakan Roulette Wheel.'],
  ['Pembentukan solusi kandidat', 'Melepas sejumlah pelanggan dari rute, kemudian menyisipkannya kembali.'],
  ['Pemeriksaan kelayakan', 'Memeriksa kelayakan rute dan susunan muatan pada rute yang berubah menggunakan EP.'],
  ['Evaluasi dan penerimaan solusi', 'Menghitung total biaya dan menentukan apakah solusi kandidat diterima atau ditolak.'],
  ['Penyesuaian bobot operator', 'Memperbarui bobot berdasarkan kinerja operator untuk iterasi berikutnya.'],
];

const PARAMS = [
  ['Jumlah iterasi maksimum H', 'Dipilih dari {250, 500, 1.000} pada uji pendahuluan'],
  ['Batas iterasi tanpa perbaikan L', 'L = ⌈ζH⌉, ζ ∈ {0,1; 0,2; 0,4}'],
  ['Tingkat pelepasan pelanggan ρ<sub>t</sub>', 'Acak 1–10% per iterasi: 1–3, 1–5, 1–8 pelanggan (25, 50, 75)'],
  ['Retensi bobot sebelumnya β', '80%'],
  ['Random seed', '0–4 (pendahuluan dan evaluasi akhir)'],
];

const box = (title, text, kind = '') => `<div class="alns-flow__box ${kind}"><b>${title}</b><span>${text}</span></div>`;

export default {
  number: '8.2',
  title: 'Adaptive Large Neighborhood Search (ALNS)',
  slides: [{
    crumbs: 'Metode Penelitian  ·  Tahap 2',
    body: `<div class="alns">
      <section class="alns-goal">
        <p class="label label--accent">Tujuan</p>
        <p class="alns-goal__text">Memperbaiki pemilihan kendaraan dan urutan kunjungan pelanggan secara iteratif untuk
          memperoleh rencana distribusi layak dengan biaya terendah.</p>
        <div class="alns-flow">
          ${box('Solusi awal', 'Kendaraan, rute,<br>dan susunan muatan layak')}
          <i class="alns-flow__arrow"></i>
          ${box('ALNS', 'Perbaikan solusi secara berulang', 'is-key')}
          <i class="alns-flow__arrow"></i>
          ${box('Solusi terbaik', 'Rencana distribusi layak<br>berbiaya terendah yang ditemukan', 'is-soft')}
        </div>
      </section>

      <section class="alns-main">
        <div>
          <p class="label label--accent">Tahapan dalam satu iterasi</p>
          <ol class="alns-steps">
            ${STEPS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}
          </ol>
        </div>
        <div>
          <p class="label label--accent">Parameter utama</p>
          <table class="table table--compact alns-params">
            <thead><tr><th>Parameter</th><th>Nilai</th></tr></thead>
            <tbody>${PARAMS.map(([p, v]) => `<tr><td>${p}</td><td>${v}</td></tr>`).join('')}</tbody>
          </table>
          <div class="alns-stop">
            <p class="label label--accent">Kriteria penghentian</p>
            <p class="alns-stop__item">${CHECK}<span>Jumlah iterasi maksimum tercapai.</span></p>
            <p class="alns-stop__or">atau</p>
            <p class="alns-stop__item">${CHECK}<span>Tidak ditemukan perbaikan solusi terbaik hingga batas iterasi yang ditentukan.</span></p>
          </div>
        </div>
      </section>

      <section class="alns-note">${INFO}
        <div><b>Ketentuan selama optimasi ALNS</b>
          <span>Profil kardus hasil Tahap 1 tetap dipertahankan. Setiap perubahan rute diperiksa kembali untuk memastikan
            kelayakan pemuatan tiga dimensi dan LIFO.</span></div>
      </section>
    </div>`,
  }],
};
