// 9 Rancangan Pengujian dan Evaluasi — Bab III §3.4 (Evaluasi, Metrik Evaluasi, Skenario Pengujian) and the instance
// split of §3.2, following the two-group proposal draft of 9 Dec 2026 (pratinjau-proposal-usulan.pdf).
// Four slides, in the order they are presented:
//   1. why and how: three comparison purposes, the test flow, what is kept equal, the independent check;
//   2. preliminary test: choosing (H, L) on 15 preliminary instances, both groups, seeds 0–4;
//   3. final evaluation, two groups: same Stage 2, the role of μ, η and the EP–FF–wall reference profile;
//   4. final evaluation, comparison: SR, extra comparisons, planned results table.
import { eq, m } from '../src/deck/markup.js';

const flowBox = (tag, title, text, kind = '') => `<div class="tp-flow__box ${kind}"><span>${tag}</span><b>${title}</b><small>${text}</small></div>`;

const CHECKS = [
  'Kelengkapan pengemasan', 'Susunan produk dalam kardus', 'Pelayanan dan armada', 'Rute dan batas jarak T<sub>k</sub>',
  'Berat dan pendinginan', 'Susunan kardus dalam kendaraan', 'Pembongkaran LIFO', 'Biaya dihitung ulang',
];

const KEPT = ['Pelanggan dan pesanan', 'Katalog produk dan kardus', 'Inventaris armada dan batas T<sub>k</sub>', 'Matriks jarak',
  'Komponen biaya', 'Operator ALNS', 'Anggaran H dan batas L', 'Daftar seed'];

// Rows of the planned comparison table; the hint names the basis of each metric (Metrik Evaluasi, Skenario Pengujian).
// Four main measures follow the proposal's metrics table (§3.4, Tabel 3.9); the remaining rows are supporting detail
// that explains where the cost comes from (proposal p. 59, 63).
const RESULT_GROUPS = [
  ['Metrik utama (Tabel 3.9)', [
    ['<b>Total biaya distribusi (Rp)</b> dan PB (%)', m`F(X^\star)`, true],
    ['Pemanfaatan volume kardus, PVK (%)', 'volume produk ÷ volume dalam kardus'],
    ['Pemanfaatan ruang muat, PRM (%)', 'volume luar kardus ÷ ruang muat terpakai'],
    ['Waktu komputasi (detik)', m`\Delta t_a=t_a^{\mathrm{akhir}}-t_a^{\mathrm{awal}}`],
  ]],
  ['Rincian pendukung, untuk menjelaskan biaya', [
    ['Jumlah kardus (unit)', 'kardus dalam profil'],
    ['Total volume luar kardus (liter)', m`\sum_{b\in\mathcal B}\bar L_b\bar W_b\bar H_b`],
    ['Jenis dan jumlah kendaraan', 'kendaraan yang digunakan'],
    ['Total jarak seluruh rute (km)', m`\sum_{k\in K_{\mathrm{pakai}}}D(R_k)`],
    ['Total biaya tetap kendaraan (Rp)', m`\sum_{k\in K_{\mathrm{pakai}}}c_{k1}`],
    ['Total biaya variabel perjalanan (Rp)', m`\sum_{k\in K_{\mathrm{pakai}}}c_{k2}D(R_k)`],
  ]],
];
const GROUP_ROW = 'font-family:var(--sans);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;'
  + 'color:var(--accent);padding-top:8px;padding-bottom:4px;background:transparent';

// Styles live with the diagram so the slide does not depend on a separate stylesheet update.
const GROUP_STYLE = `<style>
.tp-groups-fig svg { display: block; width: 100%; height: auto; overflow: visible; }
.tp-groups-fig .g-text { font-family: var(--sans); font-size: 17px; fill: var(--ink); }
.tp-groups-fig .g-text.is-strong { font-weight: 600; }
.tp-groups-fig .g-text.is-title { font-size: 19px; font-weight: 700; }
.tp-groups-fig .g-text.is-small { font-size: 14.5px; fill: var(--ink-2); }
.tp-groups-fig .g-sub { font-size: 12px; }
.tp-groups-fig .g-head { font-family: var(--sans); font-size: 16px; font-weight: 700; fill: var(--ink); }
.tp-groups-fig .g-head.is-key { fill: var(--accent); }
.tp-groups-fig .g-note { font-family: var(--sans); font-size: 13.5px; font-style: italic; fill: var(--ink-3); }
.tp-roles { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 1fr); gap: 28px; }
.tp-roles .label { margin-bottom: 6px; }
.tp-roles__table { font-size: 14.5px; }
.tp-roles__table th, .tp-roles__table td { vertical-align: top; padding: 5px 8px; }
.tp-roles__table tbody th { font-size: 18px; color: var(--accent); width: 34px; }
</style>`;

// Final evaluation, both groups: same Stage 2, different origin of the carton profile (Bab III §3.4.3).
const G_CARD = 'fill="#fbfaf6" stroke="#b9b3a6" stroke-width="1.2"';
const G_KEY = 'fill="#f3e1d6" stroke="#b8461b" stroke-width="1.2"';
const G_LINE = 'stroke="#5f5a50" stroke-width="1.6" fill="none"';
const gArrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${G_LINE} marker-end="url(#grp-arr)"/>`;
function gText(cx, cy, rows) {
  const top = cy - ((rows.length - 1) * 22) / 2 + 6;
  return rows.map((r, i) => {
    const [t, cls] = Array.isArray(r) ? r : [r, 'g-text'];
    return `<text x="${cx}" y="${top + i * 22}" text-anchor="middle" class="${cls}">${t}</text>`;
  }).join('');
}
const gBox = (x, y, w, h, rows, attrs = G_CARD) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${attrs}/>${gText(x + w / 2, y + h / 2, rows)}`;
const gIo = (x, y, w, h, rows, attrs = G_CARD) =>
  `<polygon points="${x + 16},${y} ${x + w},${y} ${x + w - 16},${y + h} ${x},${y + h}" ${attrs}/>${gText(x + w / 2, y + h / 2, rows)}`;
const sub = (base, s) => `${base}<tspan class="g-sub" dy="5">${s}</tspan>`;

const groupsDiagram = () => {
  const A = { y: 34, h: 86 }; const B = { y: 176, h: 86 };
  const ay = A.y + A.h / 2; const by = B.y + B.h / 2;
  return `${GROUP_STYLE}<figure class="figure tp-groups-fig"><svg viewBox="0 0 1424 272" role="img"
    aria-label="Dua kelompok evaluasi akhir: profil acuan dan profil hasil Tahap 1 masuk ke Tahap 2 yang sama">
    <defs><marker id="grp-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto">
      <path d="M0,1 L10,5 L0,9 z" fill="#5f5a50"/></marker></defs>
    <text x="0" y="${A.y - 12}" class="g-head">Tanpa optimasi Tahap 1</text>
    <text x="0" y="${B.y - 12}" class="g-head is-key">Dengan optimasi Tahap 1</text>

    <rect x="-8" y="${A.y - 4}" width="566" height="${A.h + 8}" rx="4" fill="none" stroke="#82858c" stroke-width="1.2" stroke-dasharray="5 4"/>
    <text x="550" y="${A.y + A.h + 22}" text-anchor="end" class="g-note">penyediaan masukan, di luar metode yang diuji</text>
    ${gIo(0, A.y, 200, A.h, ['Produk pesanan'])}
    ${gBox(250, A.y, 300, A.h, [['Penyiapan profil acuan', 'g-text is-strong'], 'EP–FF–wall (z, x, y)', ['tanpa rekursi · sekali per instans', 'g-text is-small']], 'fill="#ebe8e0" stroke="#b9b3a6" stroke-width="1.2"')}
    ${gIo(600, A.y, 230, A.h, [['Profil kardus siap', 'g-text is-strong'], sub('P', 'acuan'), ['1 profil per instans', 'g-text is-small']])}
    ${gArrow(200, ay, 248, ay)}${gArrow(550, ay, 598, ay)}

    ${gIo(0, B.y, 200, B.h, ['Produk pesanan'])}
    ${gBox(250, B.y, 300, B.h, [['Tahap 1: pengemasan EP', 'g-text is-strong'], 'γ = (μ, η): 4 μ × 3 η', ['12 konfigurasi yang diuji', 'g-text is-small']], G_KEY)}
    ${gIo(600, B.y, 230, B.h, [['Profil kardus', 'g-text is-strong'], sub('P', 'γ'), ['12 profil per instans', 'g-text is-small']], G_KEY)}
    ${gArrow(200, by, 248, by)}${gArrow(550, by, 598, by)}
    <polyline points="705,${by - 8} 709.5,${by - 12} 714,${by - 8}" stroke="#17191e" stroke-width="1.2" fill="none"/>

    ${gArrow(822, ay, 898, ay)}${gArrow(822, by, 898, by)}
    <text x="864" y="${ay - 10}" text-anchor="middle" class="g-note">× 4 μ</text>
    <text x="864" y="${by - 10}" text-anchor="middle" class="g-note">μ sama</text>

    ${gBox(900, A.y, 290, B.y + B.h - A.y, [
      ['Tahap 2 yang sama', 'g-text is-title'],
      'Konstruksi solusi awal X₀',
      'Pemuatan kardus dengan EP',
      ['μ ∈ {FF-wall, FF-layer, FF-column, BF}', 'g-text is-small'],
      'Pencarian ALNS, seed 0–4',
      ['H, L, operator, armada, jarak sama', 'g-text is-small'],
      ['isi dan jenis kardus tidak diubah', 'g-text is-small'],
    ])}
    ${gArrow(1190, ay, 1238, ay)}${gArrow(1190, by, 1238, by)}
    ${gBox(1240, A.y, 184, A.h, [['45 × 4 = 180', 'g-text is-strong'], 'pasangan', ['900 pengulangan', 'g-text is-small']])}
    ${gBox(1240, B.y, 184, B.h, [['45 × 12 = 540', 'g-text is-strong'], 'pasangan', ['2.700 pengulangan', 'g-text is-small']], G_KEY)}
  </svg></figure>`;
};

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
      subtitle: 'evaluasi akhir: dua kelompok',
      body: () => `<div class="tp tp--spread">
        <p class="rwm-lead">Kedua kelompok menjalani <b>Tahap 2 yang sama</b>. Yang berbeda hanya <b>asal profil kardus</b>
          yang masuk ke Tahap 2.</p>
        ${groupsDiagram()}
        <div class="tp-roles">
          <section><p class="label label--accent">Peran <span class="nocase">μ</span> dan <span class="nocase">η</span></p>
            <table class="tp-table tp-roles__table"><thead><tr><th></th><th>Tanpa optimasi Tahap 1</th><th>Dengan optimasi Tahap 1</th></tr></thead>
              <tbody>
                <tr><th>μ</th><td>Hanya pemuatan kardus di Tahap 2 (empat nilai).</td>
                  <td>Pengemasan Tahap 1 <b>dan</b> pemuatan Tahap 2, dengan μ yang sama.</td></tr>
                <tr><th>η</th><td><b>Tidak dipakai.</b></td>
                  <td>Hanya ambang rekursi pengemasan Tahap 1. <b>Tidak dipakai</b> pada pemuatan.</td></tr>
              </tbody></table></section>
          <section><p class="label label--accent">Untuk apa EP–FF–wall?</p>
            <p class="tp-note">Instans semisintetik tidak mempunyai profil kardus nyata. EP–FF–wall (z, x, y) tanpa rekursi
              hanya <b>menyediakan masukan "kardus siap"</b> yang dapat diulang, dari pesanan dan katalog yang sama.
              Prosedur ini <b>bukan konfigurasi yang dibandingkan</b>. Pemuatannya tetap diuji pada keempat μ, dan
              kesimpulan berlaku terhadap acuan ini.</p></section>
          <section><p class="label label--accent">Pemasangan hasil</p>
            <p class="tp-note">Setiap ${m`\gamma=(\mu,\eta)`} dibandingkan dengan acuan pada <b>μ yang sama</b>, instans dan
              seed yang sama. Hasil acuan pada satu μ dipakai untuk ketiga η, tidak dijalankan tiga kali.</p>
            <p class="tp-note">Evaluasi pengemasan saja: 12 konfigurasi + ${m`P^{\mathrm{acuan}}`} pada 135 instans, tanpa ALNS.</p></section>
        </div>
      </div>`,
    },
    {
      subtitle: 'evaluasi akhir: pembanding dan hasil',
      body: `<div class="tp">
        <div class="tp-final">
          <section class="tp-final__left">
            <p class="label label--accent">Cakupan</p>
            <p class="tp-total" style="margin-top:0">Pengemasan: 12 konfigurasi + ${m`P^{\mathrm{acuan}}`} pada 135 instans akhir
              (PVK, jumlah kardus, volume luar, waktu pengemasan, keberhasilan profil).<br>
              Rencana distribusi: 45 instans (indeks 001–015 untuk 25, 50, 75 pelanggan), <b>720 pasangan</b> dan
              <b>3.600 pengulangan ALNS</b> (5 seed per pasangan).</p>
            <p class="label label--accent">Pembanding utama</p>
            ${eq`\mathrm{SR}_{v,\gamma,\sigma}=\frac{F(X^{\star,\mathrm{acuan}}_{v,\mu,\sigma})-F(X^{\star}_{v,\gamma,\sigma})}{F(X^{\star,\mathrm{acuan}}_{v,\mu,\sigma})}\times100\%`}
            <p class="tp-note">Dipasangkan pada instans v, pengaturan μ, dan seed σ yang sama, bila kedua rencana layak.
              <b>SR &gt; 0</b>: biaya dengan Tahap 1 lebih rendah. <b>Median</b> biaya per instans menjadi dasar utama,
              rerata melengkapi.</p>
            <p class="label label--accent">Pembandingan tambahan</p>
            <ul class="tp-list">
              <li>FF-wall, FF-layer, FF-column pada η sama; BF terhadap FF-wall pada η sama; variasi tiga nilai η pada μ sama.</li>
              <li>Profil dengan PVK tertinggi terhadap profil dengan median biaya akhir terendah.</li>
              <li>${m`\mathrm{PB}=\frac{F(X_0)-F(X^\star)}{F(X_0)}\times100\%`}: perbaikan selama ALNS pada profil yang sama.</li>
            </ul>
            <p class="tp-note">Kegagalan pengemasan, konstruksi X₀, dan pemeriksaan akhir dilaporkan terpisah dan tidak
              diberi biaya nol.</p>
          </section>
          <section class="tp-final__right">
            <p class="label label--accent">Rencana penyajian hasil</p>
            <table class="tp-table tp-results"><thead><tr><th>Metrik evaluasi</th><th>Tanpa optimasi Tahap 1</th>
              <th>Dengan optimasi Tahap 1</th></tr></thead>
              <tbody>${RESULT_GROUPS.map(([group, rows], g) => `<tr><td colspan="3" style="${GROUP_ROW}${g ? ';color:var(--ink-3)' : ''}">${group}</td></tr>${
                rows.map(([label, hint, strong]) => `<tr class="${strong ? 'is-key' : ''}"${g ? ' style="color:var(--ink-2)"' : ''}><td>${label}
                <small>${hint}</small></td><td>…</td><td>…</td></tr>`).join('')}`).join('')}</tbody></table>
          </section>
        </div>
      </div>`,
    },
  ],
};
