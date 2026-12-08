// 4 Optimasi Dua Tahap — source: Bab III §3.3.2. Follows from the two linked
// sub-problems of slide 3; the packing profile is fixed input for Stage 2.
import { productCubes, openCarton, closedCartons, truckAndRoute } from '../src/deck/illustrations.js';

const step = ({ tag = '', art, title, text, profile = false }) => `<div class="stage-card${profile ? ' is-profile' : ''}">
    ${tag ? `<p class="stage-card__tag">${tag}</p>` : ''}
    <div class="stage-card__art">${art}</div>
    <h3>${title}</h3><p>${text}</p>
  </div>`;

export default {
  number: '4',
  title: 'Optimasi Dua Tahap',
  slides: [{
    body: () => `<p class="lead" style="max-width:none;font-size:24px;margin-bottom:22px">Permasalahan diselesaikan secara
        berurutan, mulai dari pengemasan produk obat-obatan hingga pemilihan kendaraan dan penyusunan rute distribusi.</p>
      <div class="stages">
        ${step({ art: productCubes(), title: 'Pesanan', text: 'Produk obat-obatan setiap pelanggan' })}<i>→</i>
        ${step({ tag: 'Tahap 1', art: openCarton(), title: 'Pengemasan produk',
          text: 'Menentukan jenis kardus dan susunan produk di dalam kardus' })}<i>→</i>
        ${step({ art: closedCartons(), title: 'Profil kardus', text: 'Jumlah, dimensi, berat, dan atribut', profile: true })}<i>→</i>
        ${step({ tag: 'Tahap 2', art: truckAndRoute(), title: 'Pemuatan dan perutean',
          text: 'Menentukan susunan muatan, kendaraan, dan rute dengan biaya minimum' })}
        <p class="stage-note">Profil kardus menjadi masukan tetap selama optimasi tahap 2.</p>
      </div>
      <div class="why">
        <p class="label label--accent">Mengapa dua tahap?</p>
        <div class="why__items">
          <div><h3><b>01</b>Ketergantungan antartahap</h3>
            <p>Hasil pengemasan menentukan karakteristik muatan yang menjadi dasar pemilihan kendaraan dan penyusunan rute.</p></div>
          <div><h3><b>02</b>Pemisahan proses optimasi</h3>
            <p>Perubahan kendaraan dan rute tidak mengharuskan produk dikemas ulang.</p></div>
        </div>
      </div>`,
  }],
};
