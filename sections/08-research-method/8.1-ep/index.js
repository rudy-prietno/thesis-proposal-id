// 8.1 Extreme Point (EP) — the FFD / BF overview, then the feasibility check items (Bab III §3.3.3).
import { m } from '../../../src/deck/markup.js';

// ------------------------------------------- feasibility check illustrations
// Side view of a carton (dashed); red = the candidate that violates the check.
const BIN = '<rect x="8" y="6" width="96" height="70" class="ck-bin"/>';
const BAD = 'class="ck-bad"';
const OK = 'class="ck-ok"';

const CHECKS = [
  { title: 'Batas dimensi kardus', ref: '3.11',
    text: 'Produk melewati batas panjang, lebar, atau tinggi kardus.',
    art: `${BIN}<rect x="70" y="40" width="52" height="36" ${BAD}/><line x1="104" y1="40" x2="104" y2="76" class="ck-cut"/>` },
  { title: 'Tumpang tindih', ref: '3.12',
    text: 'Produk menempati sebagian ruang yang sudah ditempati produk lain.',
    art: `${BIN}<rect x="18" y="34" width="54" height="42" ${OK}/><rect x="50" y="14" width="50" height="38" ${BAD}/>` },
  { title: 'Orientasi produk', ref: '3.10',
    text: 'Produk diputar selain rotasi horizontal yang diperbolehkan (0° atau 90°); tinggi tidak boleh berubah.',
    art: `${BIN}<rect x="34" y="26" width="46" height="30" transform="rotate(-32 57 41)" ${BAD}/>` },
  { title: 'Penopang tidak penuh', ref: '3.13–3.15',
    text: 'Sebagian alas produk tidak ditopang dasar kardus atau produk di bawahnya; penopang harus 100%.',
    art: `${BIN}<rect x="14" y="48" width="52" height="28" ${OK}/><rect x="36" y="20" width="62" height="28" ${BAD}/>
      <line x1="67" y1="52" x2="98" y2="52" class="ck-gap"/>` },
  { title: 'Kerapuhan', ref: '3.16',
    text: 'Produk ditempatkan di atas produk lain yang bersifat rapuh.',
    art: `${BIN}<rect x="18" y="50" width="76" height="26" class="ck-fragile"/>
      <text x="56" y="68" text-anchor="middle" class="ck-label">rapuh</text>
      <rect x="30" y="22" width="52" height="28" ${BAD}/>
      <path d="M50,30 l12,12 M62,30 l-12,12" class="ck-x"/>` },
];

const checkItem = ({ title, ref, text, art }, i) => `<li class="checklist__item">
    <svg viewBox="0 0 128 82" class="checklist__art" aria-hidden="true">${art}</svg>
    <div><h3>${i + 1}. ${title} <span class="eq-ref">(${ref})</span></h3>
      <p>${text}</p><p class="checklist__verdict">Tidak layak</p></div>
  </li>`;

export default {
  number: '8.1',
  title: 'Extreme Point (EP)',
  slides: [
    {
      body: () => `<p class="lead" style="max-width:none;font-size:23px;margin-bottom:16px">Extreme Point (EP) digunakan untuk
          menentukan posisi penempatan objek dalam ruang tiga dimensi, baik pada pengemasan produk ke dalam kardus maupun
          pemuatan kardus ke dalam kendaraan.</p>
        <div class="ep-head"><b>Extreme Point (EP)</b><span>Strategi pemilihan posisi penempatan produk</span></div>
        <div class="ep-branch" aria-hidden="true"><i></i><i></i></div>
        <div class="ep-cards">
          <div class="ep-card">
            <h3>First Fit Decreasing</h3>
            <p>Produk diurutkan (tidak rapuh lebih dulu, lalu volume terbesar), kemudian ditempatkan pada kandidat posisi
              layak <b>pertama</b> yang ditemukan.</p>
            <p class="label label--accent">Prioritas pemeriksaan titik</p>
            <dl class="ep-keys">
              <div><dt>Wall-building</dt><dd>${m`(z, x, y)`}</dd></div>
              <div><dt>Layer-building</dt><dd>${m`(y, x, z)`}</dd></div>
              <div><dt>Column-building</dt><dd>${m`(x, y, z)`}</dd></div>
            </dl>
          </div>
          <div class="ep-card">
            <h3>Best Fit</h3>
            <p>Seluruh kandidat posisi dan orientasi yang layak dievaluasi untuk menentukan posisi penempatan <b>terbaik</b>.</p>
            <p class="label label--accent">Kriteria pemilihan posisi</p>
            <div class="ep-criteria"><b>Efisiensi pemanfaatan ruang pengemasan</b>
              <span>Memilih posisi berdasarkan hasil evaluasi volume ruang yang digunakan oleh susunan produk/kardus.</span></div>
          </div>
        </div>
        <div class="ep-diff">
          <p class="label label--accent">Perbedaan utama</p>
          <div><h3>First Fit Decreasing</h3><p>Berhenti pada kandidat penempatan layak pertama.</p></div>
          <div><h3>Best Fit</h3><p>Membandingkan seluruh kandidat penempatan layak.</p></div>
        </div>`,
    },
    {
      subtitle: 'item pemeriksaan kelayakan',
      body: () => `<p class="lead" style="max-width:none;font-size:23px;margin-bottom:10px">Setiap kandidat posisi
          ${m`(e, r)`} diperiksa sebelum dipilih. Kandidat ditolak bila salah satu kondisi berikut terjadi.</p>
        <p class="small muted" style="margin:0 0 4px;max-width:none">${m`e`} = titik ekstrem, yaitu titik calon tempat sudut produk diletakkan
          ${m`(x_e, y_e, z_e)`}.<br>
          ${m`r`} = orientasi: ${m`r=0`} posisi asli ${m`(l, w, h)`}, ${m`r=1`} diputar 90° horizontal
          ${m`(w, l, h)`}.</p>
        <ol class="checklist checklist--wide">${CHECKS.map(checkItem).join('')}</ol>`,
    },
  ],
};
