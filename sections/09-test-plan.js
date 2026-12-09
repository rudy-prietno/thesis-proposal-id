// 9 Rancangan Pengujian dan Evaluasi — Bab III §3.4 (Evaluasi, Metrik Evaluasi, Skenario Pengujian) and the instance
// split of §3.2, following the two-group proposal draft of 9 Dec 2026 (pratinjau-proposal-usulan.pdf).
// Three slides, in the order they are presented:
//   1. why and how: three comparison purposes, the test flow, what is kept equal, the independent check;
//   2. preliminary test: choosing (H, L) on 15 preliminary instances, both groups, seeds 0–4;
//   3. final evaluation: packing (12 configurations) on 135 instances, routing without vs with Stage 1 on 45 instances.
import { eq, m } from '../src/deck/markup.js';

const flowBox = (tag, title, text, kind = '') => `<div class="tp-flow__box ${kind}"><span>${tag}</span><b>${title}</b><small>${text}</small></div>`;

const CHECKS = [
  'Kelengkapan pengemasan', 'Susunan produk dalam kardus', 'Pelayanan dan armada', 'Rute dan batas jarak T<sub>k</sub>',
  'Berat dan pendinginan', 'Susunan kardus dalam kendaraan', 'Pembongkaran LIFO', 'Biaya dihitung ulang',
];

const KEPT = ['Pelanggan dan pesanan', 'Katalog produk dan kardus', 'Inventaris armada dan batas T<sub>k</sub>', 'Matriks jarak',
  'Komponen biaya', 'Operator ALNS', 'Anggaran H dan batas L', 'Daftar seed'];

// Rows of the planned comparison table; the hint names the basis of each metric (Metrik Evaluasi, Skenario Pengujian).
const RESULT_ROWS = [
  ['Jumlah kardus (unit)', 'kardus dalam profil'],
  ['Total volume luar kardus (liter)', m`\sum_{b\in\mathcal B}\bar L_b\bar W_b\bar H_b`],
  ['Pemanfaatan volume kardus, PVK (%)', 'volume produk ÷ volume dalam kardus'],
  ['Jenis dan jumlah kendaraan', 'kendaraan yang digunakan'],
  ['Pemanfaatan ruang muat, PRM (%)', 'volume luar kardus ÷ ruang muat terpakai'],
  ['Total jarak seluruh rute (km)', m`\sum_{k\in K_{\mathrm{pakai}}}D(R_k)`],
  ['Total biaya tetap kendaraan (Rp)', m`\sum_{k\in K_{\mathrm{pakai}}}c_{k1}`],
  ['Total biaya variabel perjalanan (Rp)', m`\sum_{k\in K_{\mathrm{pakai}}}c_{k2}D(R_k)`],
  ['<b>Total biaya distribusi (Rp)</b>', m`F(X^\star)`, true],
  ['Waktu komputasi (detik)', m`\Delta t_a=t_a^{\mathrm{akhir}}-t_a^{\mathrm{awal}}`],
];

export default {
  number: '9',
  title: 'Rancangan Pengujian dan Evaluasi',
  slides: [
    {
      subtitle: 'tujuan dan alur pengujian',
      body: `<div class="tp tp--spread">
        <p class="rwm-lead">Pengujian membandingkan EP–ALNS <b>tanpa</b> dan <b>dengan</b> optimasi Tahap 1 pada pesanan
          pelanggan yang sama.</p>
        <div class="tp-goals">
          <div><span>1</span><b>Antarkonfigurasi</b><p>Pengaturan pengemasan mana yang menghasilkan rencana distribusi terbaik
            pada instans yang sama.</p><em>12 konfigurasi γ = (μ, η) pada pengemasan dan perutean</em></div>
          <div><span>2</span><b>Terhadap profil kardus acuan</b><p>Perubahan hasil ketika pengemasan acuan diganti oleh
            pengemasan yang diuji.</p><em>selisih relatif biaya SR</em></div>
          <div><span>3</span><b>Solusi awal dan solusi akhir</b><p>Perbaikan biaya yang diperoleh selama pencarian ALNS pada
            satu profil kardus yang tetap.</p><em>perbaikan biaya PB</em></div>
        </div>
        <div class="tp-flow">
          ${flowBox('Data', '210 instans', '75 pendahuluan + 135 evaluasi akhir; 25, 50, 75 pelanggan')}
          <i></i>${flowBox('Tahap A', 'Uji pendahuluan', '15 instans, kedua kelompok → satu pasangan (H, L)')}
          <i></i>${flowBox('Tahap B', 'Evaluasi akhir', 'pengemasan 135 instans · perutean 45 instans · seed 0–4', 'is-key')}
          <i></i>${flowBox('Pemeriksaan', 'Pemeriksa independen', 'X₀ dan X⋆ dihitung ulang')}
          <i></i>${flowBox('Hasil', 'Metrik dan perbandingan', 'biaya, PB, PVK, PRM, waktu', 'is-soft')}
        </div>
        <div class="tp-bottom">
          <section><p class="label label--accent">Dipertahankan sama pada setiap pembandingan</p>
            <ul class="tp-kept">${KEPT.map((k) => `<li>${k}</li>`).join('')}</ul>
            <p class="tp-note">Pengemasan dan konstruksi X₀ tanpa bilangan acak, cukup sekali per instans dan konfigurasi.
              Hanya pencarian ALNS yang diulang dengan lima seed. Pengujian memakai lima proses pekerja paralel; waktu
              setiap tahap diukur dengan jam monoton di dalam proses.</p></section>
          <section><p class="label label--accent">Pemeriksaan independen X₀ dan X⋆</p>
            <ol class="tp-checks">${CHECKS.map((c) => `<li>${c}</li>`).join('')}</ol>
            <p class="tp-note">Pemeriksa membaca rute serta posisi dan orientasi setiap produk dan kardus, lalu menghitung ulang
              seluruh kendala dan biaya tanpa memakai hasil pencarian (Krebs dkk., 2023).</p></section>
        </div>
      </div>`,
    },
    {
      subtitle: 'uji pendahuluan: memilih H dan L',
      body: `<div class="tp tp--spread">
        <p class="rwm-lead"><b>H</b> = jumlah maksimum iterasi ALNS.<br>
          <b>L</b> = batas iterasi berturut-turut tanpa penurunan biaya solusi terbaik.<br>
          Pencarian berhenti saat salah satu tercapai. Satu pasangan (H, L) dipilih di sini, lalu dipakai tetap
          pada evaluasi akhir.</p>
        <div class="tp-two">
          <section>
            <p class="label label--accent">1 · Calon parameter</p>
            <table class="tp-table tp-table--grid"><thead><tr><th>Calon H</th><th>L, ζ = 0,1</th><th>L, ζ = 0,2</th><th>L, ζ = 0,4</th></tr></thead>
              <tbody>${[[250, 25, 50, 100], [500, 50, 100, 200], ['1.000', 100, 200, 400]]
                .map((r) => `<tr>${r.map((v, i) => (i ? `<td>${v}</td>` : `<th>${v}</th>`)).join('')}</tr>`).join('')}</tbody></table>
            <p class="tp-note">${m`L=\lceil\zeta H\rceil`} → 3 × 3 = <b>9 pasangan calon</b>.<br>
              Contoh (500, 100): paling banyak 500
              iterasi, berhenti lebih awal setelah 100 iterasi tanpa perbaikan.</p>
            <p class="label label--accent">2 · Cara menjalankan</p>
            <ul class="tp-list">
              <li><b>15 instans</b> pendahuluan (lima untuk setiap ukuran 25, 50, dan 75 pelanggan), terpisah dari 135 instans evaluasi akhir.</li>
              <li><b>Kedua kelompok</b> dengan pengaturan evaluasi akhir: profil acuan pada empat μ, dan 12 konfigurasi (empat μ × η ∈ {0,5; 0,7; 0,9}). Seed 0–4.</li>
              <li>Setiap H dijalankan sampai H iterasi. Ketiga calon L dibaca dari <b>satu riwayat</b> yang sama.</li>
              <li>${m`15\times4\times5\times3`} = 900 (tanpa Tahap 1) + ${m`15\times12\times5\times3`} = 2.700 (dengan Tahap 1)
                = <b>3.600 riwayat</b> ALNS → 10.800 catatan calon.</li>
            </ul>
          </section>
          <section>
            <p class="label label--accent">3 · Aturan pemilihan</p>
            <div class="tp-steps">
              <div><span>a</span><div><b>Selisih biaya terhadap calon terbaik</b>
                ${eq`g_j(\theta)=\frac{F_j(\theta)-F_j^{\mathrm{ref}}}{F_j^{\mathrm{ref}}}\times100\%`}
                <small>θ = (H, L).<br>${m`F_j^{\mathrm{ref}}`} = biaya terendah di antara 9 calon pada kombinasi kelompok,
                  instans, konfigurasi, dan seed j yang sama.</small></div></div>
              <div><span>b</span><div><b>Kualitas diukur pada ukuran terburuk</b>
                ${eq`Q(\theta)=\max_{n\in\{25,50,75\}} Q_n(\theta)\le 1\%`}
                <small>${m`Q_n`} = rerata ${m`g_j`} yang lebih besar dari kedua kelompok pada ukuran n.<br>Satu kelompok atau ukuran tidak menutupi yang lain.</small></div></div>
              <div><span>c</span><div><b>Di antara yang lolos, pilih yang tercepat</b>
                <small>Rerata waktu pencarian pada enam kombinasi kelompok × ukuran, bobot sama. Jika sama: H lebih kecil, lalu L lebih kecil.</small></div></div>
              <div><span>d</span><div><b>Jika tidak ada yang lolos 1%</b>
                <small>Pilih Q terkecil, lalu waktu, H, dan L. Ketidakcapaian 1% dilaporkan. Satu pasangan dipakai untuk kedua kelompok, seluruh ukuran, dan konfigurasi.</small></div></div>
            </div>
            <p class="tp-note">Batas 1% adalah toleransi pemilihan parameter, bukan klaim kedekatan dengan optimum global.
              Hanya hasil dengan profil berhasil, X₀ layak, dan rekaman lengkap yang dibandingkan; kegagalan tidak diberi biaya nol.</p>
          </section>
        </div>
      </div>`,
    },
    {
      subtitle: 'evaluasi akhir',
      body: `<div class="tp">
        <div class="tp-final">
          <section class="tp-final__left">
            <p class="tp-note"><b>Evaluasi pengemasan:</b> 12 konfigurasi + ${m`P^{\mathrm{acuan}}`} pada seluruh 135 instans
              akhir, tanpa ALNS: PVK, jumlah kardus, volume luar, waktu pengemasan, dan keberhasilan profil.</p>
            <p class="label label--accent">Rencana distribusi: dua kelompok pada 45 instans yang sama</p>
            <div class="tp-groups">
              <div><b>Tanpa optimasi Tahap 1</b>
                <p>Profil kardus siap ${m`P^{\mathrm{acuan}}`}: EP–FF wall (z, x, y), tanpa rekursi η, disiapkan sekali per instans.</p>
                <p>Dimuat dengan empat pengaturan μ; hasilnya dipakai kembali untuk ketiga η.</p>
                <em>45 × 4 = 180 pasangan · 900 pengulangan</em></div>
              <div class="is-key"><b>Dengan optimasi Tahap 1</b>
                <p>EP mengemas produk sesuai ${m`\gamma=(\mu,\eta)`}: μ ∈ {FF-wall, FF-layer, FF-column, BF}, η ∈ {0,5; 0,7; 0,9}.</p>
                <p>12 konfigurasi, masing-masing profil ${m`\widehat P_\gamma`}.</p>
                <em>45 × 12 = 540 pasangan · 2.700 pengulangan</em></div>
            </div>
            <p class="tp-total">45 instans (indeks 001–015: 15 × 25, 15 × 50, 15 × 75 pelanggan). Total <b>720 pasangan</b> dan <b>3.600 pengulangan ALNS</b> (5 seed per pasangan).</p>
            <p class="label label--accent">Pembanding utama</p>
            ${eq`\mathrm{SR}_{v,\gamma,\sigma}=\frac{F(X^{\star,\mathrm{acuan}}_{v,\mu,\sigma})-F(X^{\star}_{v,\gamma,\sigma})}{F(X^{\star,\mathrm{acuan}}_{v,\mu,\sigma})}\times100\%`}
            <p class="tp-note">Dipasangkan pada instans v, pengaturan μ, dan seed σ yang sama. <b>SR &gt; 0</b>: biaya dengan Tahap 1
              lebih rendah. <b>Median</b> biaya per instans menjadi dasar utama, rerata melengkapi.</p>
            <p class="label label--accent">Pembandingan tambahan</p>
            <ul class="tp-list">
              <li>FF-wall, FF-layer, FF-column pada η sama; BF terhadap FF-wall pada η sama; variasi tiga nilai η pada μ sama, baik untuk pengemasan maupun rencana distribusi.</li>
              <li>Profil dengan PVK tertinggi terhadap profil dengan median biaya akhir terendah.</li>
              <li>${m`\mathrm{PB}=\frac{F(X_0)-F(X^\star)}{F(X_0)}\times100\%`}: perbaikan selama ALNS pada profil yang sama.</li>
            </ul>
          </section>
          <section class="tp-final__right">
            <p class="label label--accent">Rencana penyajian hasil</p>
            <table class="tp-table tp-results"><thead><tr><th>Metrik evaluasi</th><th>Tanpa optimasi Tahap 1</th>
              <th>Dengan optimasi Tahap 1</th></tr></thead>
              <tbody>${RESULT_ROWS.map(([label, hint, strong]) => `<tr class="${strong ? 'is-key' : ''}"><td>${label}
                <small>${hint}</small></td><td>…</td><td>…</td></tr>`).join('')}</tbody></table>
          </section>
        </div>
      </div>`,
    },
  ],
};
