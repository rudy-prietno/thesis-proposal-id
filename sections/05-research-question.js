// 5 Pertanyaan Penelitian — one main question and three sub-questions, one per stage.
// Derived from Rumusan Masalah (§1.2) and the test design (§3.4).

import { openCarton, boxTruck } from '../src/deck/illustrations.js';

/** PP3: final cost without vs with Stage 1 (conceptual bars, no data). */
function barsArt() {
  return `<svg viewBox="0 0 300 190" class="art-svg" aria-hidden="true">
    <defs><marker id="rq-arr" viewBox="0 0 10 10" refX="5" refY="9" markerWidth="9" markerHeight="9" orient="auto">
      <path d="M1,0 L5,9 L9,0" fill="none" stroke="#2f6f4f" stroke-width="1.8"/></marker></defs>
    <line x1="40" y1="20" x2="40" y2="150" stroke="#a7a294" stroke-width="2"/>
    <line x1="40" y1="150" x2="280" y2="150" stroke="#a7a294" stroke-width="2"/>
    <rect x="66" y="52" width="72" height="98" fill="#aaa69c"/>
    <rect x="182" y="86" width="72" height="64" fill="#2f6f4f" opacity="0.8"/>
    <path d="M102,38 H218 V72" fill="none" stroke="#2f6f4f" stroke-width="2" stroke-dasharray="6 5"/>
    <path d="M211,68 L218,78 L225,68" fill="none" stroke="#2f6f4f" stroke-width="2"/>
    <text x="102" y="172" text-anchor="middle" class="rq-axis">Tanpa tahap 1</text>
    <text x="218" y="172" text-anchor="middle" class="rq-axis">Dengan tahap 1</text>
  </svg>`;
}

// ------------------------------------------------------------------- cards

const card = ({ tag, art, title, question, method, measure }) => `<article class="rq-card">
    <p class="rq-tag">${tag}</p>
    <div class="rq-art">${art}</div>
    <h3>${title}</h3>
    <p class="rq-question">${question}</p>
    <dl class="rq-meta"><dt>Metode</dt><dd>${method}</dd><dt>Ukuran</dt><dd>${measure}</dd></dl>
  </article>`;

export default {
  number: '5',
  title: 'Pertanyaan Penelitian',
  slides: [{
    body: () => `<p class="rq-main">Bagaimana meminimalkan total biaya distribusi obat-obatan dengan memenuhi kendala
        pengemasan, pemuatan tiga dimensi, dan perutean?</p>
      <div class="rq-cards">
        ${card({ tag: 'PP1 · Tahap 1', art: openCarton(), title: 'Pengemasan produk',
          question: 'Bagaimana konfigurasi EP memengaruhi jumlah kardus dan pemanfaatan volumenya untuk pesanan obat-obatan?',
          method: 'EP dengan <i>First Fit Decreasing</i> (FFD) dan <i>Best Fit Decreasing</i> (BFD)', measure: 'Jumlah kardus dan pemanfaatan volume kardus' })}
        ${card({ tag: 'PP2 · Tahap 2', art: boxTruck(), title: 'Pemuatan dan perutean',
          question: 'Bagaimana menentukan kendaraan dan rute dengan biaya minimum serta memenuhi seluruh kendala?',
          method: 'Konstruksi berbasis EP + ALNS', measure: 'Total biaya, kelayakan, dan pemanfaatan ruang muat' })}
        ${card({ tag: 'PP3 · Tahap 1 + 2', art: barsArt(), title: 'Pengaruh optimasi dua tahap',
          question: 'Seberapa besar perbedaan total biaya distribusi tanpa dan dengan optimasi tahap 1?',
          method: 'Perbandingan berpasangan', measure: 'Selisih relatif total biaya distribusi' })}
      </div>
      <dl class="rq-terms">
        <div><dt><i>Extreme Point</i> (EP)</dt><dd>Heuristik penempatan tiga dimensi: objek diletakkan pada titik-titik calon
          (titik ekstrem) yang terbentuk dari sudut objek yang sudah ditempatkan (Crainic dkk., 2008).</dd></div>
        <div><dt><i>Adaptive Large Neighborhood Search</i> (ALNS)</dt><dd>Metaheuristik yang memperbaiki solusi dengan melepas
          sebagian pelanggan lalu menyisipkannya kembali; operator dipilih adaptif menurut kinerjanya (Ropke &amp; Pisinger, 2006).</dd></div>
      </dl>`,
  }],
};
