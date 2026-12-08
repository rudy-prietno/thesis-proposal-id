// 6 Tujuan Penelitian dan Fungsi Tujuan — source: Bab I §1.4–1.5, Bab III Pers. 3.1.
import { eq } from '../src/deck/markup.js';

/** Line icons for the three constraint groups (stroke only, accent colour). */
const icon = (paths) => `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor"
  stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  carton: icon('<path d="M24 6 40 14v20L24 42 8 34V14z"/><path d="M8 14l16 8 16-8M24 22v20"/>'),
  truck: icon('<path d="M5 13h24v20H5zM29 20h8l6 7v6H29z"/><circle cx="13" cy="35" r="4" fill="var(--paper)"/><circle cx="35" cy="35" r="4" fill="var(--paper)"/>'),
  route: icon('<circle cx="11" cy="36" r="5"/><circle cx="37" cy="12" r="5"/><path d="M15 33l18-18"/><circle cx="29" cy="30" r="4"/>'),
};


export default {
  number: '6',
  title: 'Tujuan Penelitian dan Fungsi Tujuan',
  slides: [
    {
      body: `<div class="obj">
        <div class="obj__left">
          <p class="label label--accent">Tujuan penelitian</p>
          <p class="obj__aim">Meminimalkan total biaya distribusi obat-obatan pada armada heterogen melalui pendekatan
            optimasi dua tahap.</p>
          <p class="small" style="margin:0 0 10px">Dengan mempertimbangkan tiga kendala utama:</p>
          <div class="obj__icons">
            <div>${ICONS.carton}<span>Pengemasan produk</span></div>
            <div>${ICONS.truck}<span>Pemuatan 3D</span></div>
            <div>${ICONS.route}<span>Perutean kendaraan</span></div>
          </div>
          <p class="label label--accent obj__rule">Manfaat penelitian</p>
          <ul class="list small">
            <li>Memahami pengaruh konfigurasi pengemasan terhadap pemanfaatan ruang, kelayakan pemuatan, dan total
              biaya distribusi.</li>
            <li>Memberikan acuan bagi PBF dalam merencanakan pengemasan, pemuatan, pemilihan kendaraan, dan penyusunan rute.</li>
          </ul>
        </div>
        <div class="obj__right">
          <p class="label label--accent">Fungsi tujuan (3.1)</p>
          ${eq`\min f(\mathbf x)=\underbrace{\sum_{(i,j)\in E}\sum_{k\in K}x_{ijk}\,d_{ij}\,c_{k2}}_{\text{Biaya perjalanan}}
            +\underbrace{\sum_{j\in C}\sum_{k\in K}x_{0jk}\,c_{k1}}_{\text{Biaya tetap kendaraan}}`}
          <p class="small" style="margin:0 0 6px">Total biaya distribusi dihitung berdasarkan dua komponen:</p>
          <div class="obj__terms">
            <div>
              <h3>Biaya perjalanan</h3>
              <p class="small">Biaya non-BBM berdasarkan jarak tempuh seluruh rute, termasuk perjalanan kembali ke depot. Tarif c<sub>k2</sub> adalah parameter simulasi (Rp500, Rp1.700, Rp1.850/km).</p>
              ${eq`T_k=Q_k^{\mathrm{BBM}}\,e_k`}
              <p class="small">Jarak tempuh maksimum kendaraan ditentukan oleh kapasitas tangki dan efisiensi konsumsi BBM.</p>
            </div>
            <div>
              <h3>Biaya tetap kendaraan</h3>
              <p class="small">Dikenakan satu kali untuk setiap kendaraan yang digunakan, termasuk BBM satu tangki penuh
                tanpa pengurangan atas sisa BBM.</p>
              ${eq`m_k^{\mathrm{BBM}}=Q_k^{\mathrm{BBM}}p_k,\qquad c_{k1}=m_k^{\mathrm{BBM}}+h_k`}
            </div>
          </div>
        </div>
      </div>
      <div class="obj__link">
        <p class="label label--accent">Keterkaitan pengemasan dengan fungsi tujuan</p>
        <div class="obj__linkrow">
          <div class="chain">
            <span>Pengemasan produk</span><i>→</i><span>Profil kardus</span><i>→</i><span>Kendaraan dan rute</span><i>→</i>
            <span class="is-end">Total biaya distribusi</span>
          </div>
          <p class="small">Biaya kardus tidak dihitung langsung dalam fungsi tujuan. Namun, jumlah, dimensi, berat, dan
            karakteristik kardus memengaruhi pemilihan kendaraan dan penyusunan rute, sehingga berdampak pada total biaya distribusi.</p>
        </div>
      </div>`,
    },
  ],
};
