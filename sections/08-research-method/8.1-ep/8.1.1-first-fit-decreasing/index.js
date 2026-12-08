// 8.1.1 First Fit Decreasing — ordering, first-fit selection and the three point-priority rules,
// plus a side-by-side comparison of the three FF modes.
import { tex } from '../../../../src/deck/markup.js';
import { fillRuleArt } from '../../../../src/deck/illustrations.js';
import { mountPackingCompare } from '../../../../src/simulations/packing-compare.js';

const NUMBER = '8.1.1';
const TITLE = 'First Fit Decreasing';

const numbered = (items) => `<ol class="ffd-steps">${items.map(([title, text]) =>
  `<li><b>${title}</b><span>${text}</span></li>`).join('')}</ol>`;

const ruleCard = (kind, title, key, text) => `<div class="ffd-rule">
    <div class="ffd-rule__art">${fillRuleArt(kind)}</div>
    <div><h3>${title}<span>${tex(key)}</span></h3><p>${text}</p></div>
  </div>`;

export default {
  number: NUMBER,
  title: TITLE,
  slides: [{
    body: () => `<p class="lead" style="max-width:none;font-size:22px;margin-bottom:14px">Produk obat-obatan diurutkan berdasarkan
        prioritas pengemasan, kemudian ditempatkan pada posisi dan orientasi pertama yang memenuhi seluruh kendala.</p>
      <div class="ffd">
        <div>
          <p class="label label--accent">Decreasing — pengurutan produk</p>
          ${numbered([
            ['Prioritas kerapuhan', 'Produk tidak rapuh diproses terlebih dahulu, kemudian produk rapuh.'],
            ['Prioritas volume', 'Pada kelompok kerapuhan yang sama, produk diurutkan dari volume terbesar hingga terkecil.'],
            ['Prioritas identitas produk', 'Jika volume sama, urutan ditentukan berdasarkan ID produk, kemudian nomor unit.'],
          ])}
          <p class="label label--accent ffd-rule-top">Pemeriksaan kelayakan</p>
          <ul class="ffd-checks">
            <li>Produk berada sepenuhnya di dalam batas dimensi kardus.</li>
            <li>Produk tidak saling bertumpang tindih.</li>
            <li>Orientasi produk hanya diperbolehkan 0° atau 90° secara horizontal.</li>
            <li>Seluruh permukaan alas produk memperoleh penopang penuh (100%).</li>
            <li>Produk tidak ditempatkan di atas produk yang bersifat rapuh.</li>
          </ul>
        </div>
        <div>
          <p class="label label--accent">First fit — pemilihan posisi</p>
          ${numbered([
            ['Pemeriksaan kardus', 'Memeriksa kardus yang telah dibuka berdasarkan urutan pembukaannya.'],
            ['Pengurutan titik EP', 'Mengurutkan titik kandidat berdasarkan aturan penempatan yang digunakan.'],
            ['Pemeriksaan orientasi', 'Pada setiap titik, memeriksa orientasi produk 0°, kemudian 90°.'],
            ['Penempatan produk', 'Menempatkan produk pada posisi dan orientasi pertama yang memenuhi seluruh kendala. Jika tidak ditemukan, periksa kardus berikutnya.'],
          ])}
        </div>
        <div>
          <p class="label label--accent">Tiga aturan prioritas penempatan</p>
          ${ruleCard('wall', 'Wall-building', '(z, x, y)', 'Memprioritaskan titik dengan koordinat z terkecil, kemudian x dan y.')}
          ${ruleCard('layer', 'Layer-building', '(y, x, z)', 'Memprioritaskan titik dengan koordinat y terkecil, kemudian x dan z.')}
          ${ruleCard('column', 'Column-building', '(x, y, z)', 'Memprioritaskan titik dengan koordinat x terkecil, kemudian y dan z.')}
          <p class="label label--accent ffd-rule-top">Pemilihan jenis kardus</p>
          <ul class="ffd-carton">
            <li><b>Katalog ${tex('G_c')}:</b> jika ada produk berpendingin, seluruh produk pelanggan dikemas di COLD-S atau
              COLD-M; jika tidak ada, hanya di AMB-S, AMB-M, atau AMB-T.</li>
            <li><b>Kardus baru:</b> jenis pertama dalam ${tex('G_c')}, dari volume dalam terbesar, yang memuat produk di (0, 0, 0).</li>
            <li><b>Rekursi ${tex('\\eta')}:</b> kardus dengan pemanfaatan di bawah ${tex('\\eta')} dikemas ulang dengan jenis
              ${tex('G_c')} yang lebih kecil.</li>
          </ul>
        </div>
      </div>`,
  }],
};

/** Shown after 8.1.1.3: the same order under all three FF rules, and which rule is recommended. */
export const comparison = {
  number: NUMBER,
  title: TITLE,
  slides: [{
    subtitle: 'perbandingan wall · layer · column',
    layout: 'sim',
    body: '',
    mount: (el, ctx) => mountPackingCompare(el, ctx, {
      configs: [['first', 'wall'], ['first', 'layer'], ['first', 'column']], customer: 'DEMO17', recursive: true,
    }),
  }],
};
