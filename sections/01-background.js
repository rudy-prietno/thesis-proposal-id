// 1 Background — source: Bab I, Latar Belakang Masalah (P01–P09).
import { svg, node, arrow, note } from '../src/deck/diagram.js';

const chain = svg(1424, 250, `
  ${node(0, 70, 236, 110, 'Pesanan', { lines: ['banyak jenis obat-obatan,', 'jumlah kecil per jenis'] })}
  ${node(297, 70, 236, 110, 'Pengemasan', { kind: 'key', lines: ['produk → kardus', 'jenis & penataan'] })}
  ${node(594, 70, 236, 110, 'Kendaraan', { lines: ['armada heterogen,', 'berpendingin / tidak'] })}
  ${node(891, 70, 236, 110, 'Muatan 3D', { lines: ['susunan kardus', 'di ruang muat'] })}
  ${node(1188, 70, 236, 110, 'Rute', { lines: ['urutan kunjungan', '& jarak tempuh'] })}
  ${arrow([236, 125], [295, 125])}${arrow([533, 125], [592, 125])}${arrow([830, 125], [889, 125])}${arrow([1127, 125], [1186, 125])}
  <path class="edge" d="M1306,70 C1306,22 1009,22 1009,68" marker-end="url(#arr)"/>
  ${note(1157, 16, 'urutan kunjungan menentukan akses bongkar (LIFO)', 'middle')}
  ${note(415, 212, 'jumlah, dimensi, berat,', 'middle')}${note(415, 230, 'rapuh, perlu dingin', 'middle')}
  ${note(712, 212, 'kapasitas berat & ruang,', 'middle')}${note(712, 230, 'biaya tetap & per km', 'middle')}
  ${note(1009, 212, 'orientasi, tanpa overlap,', 'middle')}${note(1009, 230, 'penopang, kerapuhan', 'middle')}`);

// Outline icons (24×24, stroke = currentColor) for the operating conditions.
const ICON = {
  order: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2.5h6v3H9z"/><path d="M8.5 10h.01M11 10h4.5M8.5 13.5h.01M11 13.5h4.5M8.5 17h.01M11 17h4.5"/>',
  box: '<path d="M12 2.8l8 4.4v9.6l-8 4.4-8-4.4V7.2z"/><path d="M4 7.2l8 4.4 8-4.4M12 11.6v9.6"/>',
  truck: '<path d="M2.5 6.5h11v9.5h-11z"/><path d="M13.5 9.5h4l3 3.5v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  shield: '<path d="M12 2.8l7.5 3v5.6c0 4.6-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5.2-7.5-9.8V5.8z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
};
const icon = (name) => `<svg class="bg-cond__icon" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

const CONDITIONS = [
  ['order', 'Penerimaan pesanan', 'Pelanggan yang dilayani pada setiap periode pengiriman ditentukan berdasarkan pesanan yang diterima.'],
  ['box', 'Karakteristik pesanan', 'Pelanggan dapat memesan berbagai jenis produk obat-obatan dalam jumlah kecil sehingga perlu dikemas ke dalam kardus sebelum dikirim.'],
  ['truck', 'Kebutuhan distribusi', 'Produk yang telah dikemas perlu dikirim menggunakan kendaraan yang sesuai dengan karakteristik muatannya.'],
  ['shield', 'Tuntutan operasional', 'Distribusi perlu menjaga mutu obat-obatan dan ketepatan pengiriman dengan biaya yang terkendali.'],
];

export default {
  number: '1',
  title: 'Latar Belakang',
  slides: [
    {
      body: `<div class="bg">
        <div class="bg-fact">
          <div class="bg-fact__number">1.076</div>
          <p class="bg-fact__caption">Sarana kesehatan sebagai calon pelanggan di DIY</p>
          <dl class="bg-fact__rows">
            <div><dt>Apotek</dt><dd>559</dd></div>
            <div><dt>Klinik pratama</dt><dd>335</dd></div>
            <div><dt>Klinik utama</dt><dd>102</dd></div>
            <div><dt>Rumah sakit</dt><dd>80</dd></div>
          </dl>
          <p class="bg-fact__source">Sumber: Dinas Kesehatan DIY (2024), data 2023.</p>
        </div>
        <div class="bg-cond">
          <h2>Kondisi Operasional Distribusi Obat-Obatan</h2>
          <ul>
            ${CONDITIONS.map(([k, t, d]) => `<li>${icon(k)}<b>${t}</b><span>${d}</span></li>`).join('')}
          </ul>
        </div>
      </div>`,
    },
    {
      subtitle: 'keputusan yang saling terkait',
      body: `
        ${chain}
        <div class="cols--3 cols" style="margin-top:6px">
          <div><p class="label">Pengemasan memengaruhi biaya</p>
            <p class="small">Pada uji satu dimensi (80 kotak, 50 tujuan), <i>mean best fit</i> menghasilkan biaya 21,8% lebih
            rendah daripada <i>separated packing and routing</i>. Model 3D-nya belum memuat LIFO dan kestabilan muatan.</p>
            <p class="source">Liu dkk. (2024)</p></div>
          <div><p class="label">Kapasitas cukup ≠ muatan layak</p>
            <p class="small">Berat dan volume yang cukup belum menjamin semua kardus bisa diletakkan. Dimensi, orientasi,
            tumpang tindih, kerapuhan, dan bidang penopang membatasi posisi.</p>
            <p class="source">Wei dkk. (2014); Krebs dkk. (2021)</p></div>
          <div><p class="label">Urutan kunjungan mengubah akses</p>
            <p class="small">LIFO: kardus pelanggan yang sedang dilayani harus bisa dikeluarkan tanpa memindahkan
            kardus pelanggan berikutnya. Rute yang sama menentukan jarak <i>dan</i> kelayakan susunan.</p>
            <p class="source">Gendreau dkk. (2006)</p></div>
        </div>`,
    },
  ],
};
