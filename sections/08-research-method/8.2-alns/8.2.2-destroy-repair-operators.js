// 8.2.2 Destroy & Repair Operators — Tabel 3.4 (destroy) and 3.5 (repair), regret formula (Bab III).
// One card per operator with a small numeric illustration; the numbers are teaching examples, not engine output.
import { m } from '../../../src/deck/markup.js';

const chips = (items) => `<div class="drop-chips">${items.map(([id, value, tone = '']) =>
  `<span class="${tone}"><b>${id}</b>${value ? `<em>${value}</em>` : ''}</span>`).join('')}</div>`;

const card = (title, text, exampleLabel, example, result, extra = '') => `<article class="drop-card">
  <h3>${title}</h3><p class="drop-card__text">${text}</p>
  <div class="drop-card__example"><p class="drop-card__label">${exampleLabel}</p>${example}</div>
  <p class="drop-card__result">${result}</p>${extra}</article>`;

const DESTROY = [
  card('Random Removal', 'Memilih pelanggan secara acak dengan peluang yang sama, tanpa pengulangan.',
    'Contoh pemilihan acak',
    chips([['C02', '', 'is-out'], ['C04'], ['C05'], ['C08', '', 'is-out'], ['C13']]),
    '<b>Dilepas:</b> C02 dan C08.'),
  card('Cost-based Worst Removal',
    'Memilih pelanggan dengan pengurangan biaya terbesar, kemudian menghitung ulang setelah setiap pelepasan.',
    'Contoh pengurangan biaya pelepasan',
    chips([['C02', 'Rp6.000'], ['C04', 'Rp12.000', 'is-out'], ['C08', 'Rp9.000']]),
    '<b>Dilepas terlebih dahulu:</b> C04.', '<p class="drop-card__note">Pengurangan biaya pelanggan tersisa dihitung kembali.</p>'),
  card('Related Removal',
    'Memilih pelanggan acuan secara acak, kemudian melepaskan pelanggan berdasarkan kedekatan jarak terhadap acuan tersebut.',
    'Contoh · C04 sebagai pelanggan acuan',
    chips([['C02', '2 km', 'is-out'], ['C05', '5 km'], ['C08', '9 km']]),
    '<b>Dilepas:</b> C04 sebagai acuan, kemudian C02.'),
];

const REGRET = [['C02', 3, 4, 5], ['C04', 5, 9, 12], ['C08', 7, 8, 10]];
const regret = ([, a, b, c]) => (b - a) + (c - a);

const REPAIR = [
  card('Greedy Insertion', 'Memilih pelanggan dan posisi kunjungan dengan tambahan biaya terkecil.',
    'Contoh tambahan biaya penyisipan',
    chips([['C02', 'Rp3.000', 'is-in'], ['C04', 'Rp5.000'], ['C08', 'Rp7.000']]),
    '<b>Disisipkan terlebih dahulu:</b> C02.'),
  card('Regret-3 Insertion',
    'Memprioritaskan pelanggan dengan risiko kenaikan biaya terbesar apabila penyisipannya ditunda.',
    'Contoh biaya pada tiga alternatif kendaraan (ribuan Rp)',
    `<table class="drop-regret"><thead><tr><th>Pelanggan</th><th>K1</th><th>K2</th><th>K3</th><th>Regret</th></tr></thead>
      <tbody>${REGRET.map((r) => `<tr class="${r[0] === 'C04' ? 'is-in' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td>
        <td>${r[3]}</td><td><b>${regret(r)}</b></td></tr>`).join('')}</tbody></table>`,
    `<b>Disisipkan terlebih dahulu:</b> C04 pada K1. <span class="drop-card__eq">${m`\mathrm{reg}_{C04}=(9-5)+(12-5)=11`}</span>`),
  card('Random-order Cheapest Insertion',
    'Mengacak urutan pelanggan satu kali, kemudian memilih posisi penyisipan dengan tambahan biaya terkecil untuk setiap pelanggan.',
    'Contoh urutan setelah pengacakan',
    `<div class="drop-order">${['C08', 'C02', 'C04'].map((id, i) => `<span><b>${id}</b><em>Urutan ${i + 1}</em></span>`).join('<i>→</i>')}</div>`,
    '<b>Disisipkan terlebih dahulu:</b> C08, pada posisi dengan tambahan biaya terkecil.'),
];

const INFO = `<svg class="alns-ico alns-ico--info" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="0.6"/></svg>`;

export default {
  number: '8.2.2',
  title: 'Destroy & Repair Operators',
  slides: [{
    body: `<div class="drop">
      <p class="rwm-lead">Membentuk alternatif solusi melalui pelepasan dan penyisipan kembali pelanggan untuk memperbaiki
        penugasan kendaraan dan urutan kunjungan.</p>
      <div class="drop-grid">
        <div class="drop-head"><b>Destroy</b><span>Menentukan pelanggan yang dilepas</span></div>${DESTROY.join('')}
        <div class="drop-head"><b>Repair</b><span>Menentukan penyisipan kembali pelanggan</span></div>${REPAIR.join('')}
      </div>
      <p class="drop-foot">${INFO}<span>Pada setiap iterasi, Roulette Wheel memilih satu operator Destroy dan satu operator Repair.
        Solusi kandidat yang berhasil dibentuk selanjutnya diperiksa kelayakannya.</span></p>
    </div>`,
  }],
};
