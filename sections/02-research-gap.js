// 2 Celah Penelitian (research gap) — source: Bab II, Tabel 2.1 (Tinjauan pustaka) and Bab I P10.
import { table } from '../src/deck/markup.js';

const Y = '<span class="yes">✓</span>';
const N = '<span class="no">✗</span>';
const D = '<span class="na">–</span>';

const review = table(
  ['Penelitian', 'Keputusan dan barang yang dimuat', 'Metode', 'Batas cakupan'],
  [
    ['Lee &amp; Kim (2024)', 'Pengelompokan pesanan farmasi menurut suhu dan berat', 'MILP, GA hibrida', 'Armada homogen, tanpa pembentukan kardus dan susunan 3D'],
    ['Gendreau dkk. (2006)', 'Rute dan susunan barang balok pelanggan', 'Nested Tabu Search', 'Armada homogen, jumlah dan dimensi barang sebagai masukan'],
    ['Krebs dkk. (2021)', 'Perutean dengan kendala pemuatan praktis', 'ALNS, DBLF', 'Tanpa pembentukan kardus dari produk'],
    ['Wei dkk. (2014)', 'Kendaraan heterogen, rute, pemuatan kotak', 'AVNS, first-fit berbasis EP', 'Kotak sebagai masukan, armada per tipe tak terbatas, tanpa pendinginan'],
    ['Meliani dkk. (2022)', 'Rute dan pemuatan pada kendaraan heterogen', 'Tabu Search, EP–FFD', 'Jumlah dan dimensi kotak tetap'],
    ['Tsao dkk. (2024)', 'Ukuran wadah dan penataan produk pesanan', 'FFD, SA, hibrida', 'Tanpa perutean'],
    ['Liu dkk. (2024)', 'Kotak → palet → truk, dan perutean', 'MILP, heuristik konstruktif', 'Tanpa LIFO dan kestabilan, geometri pada tingkat kotak'],
  ],
  { className: 'table' },
);

const matrix = table(
  ['Penelitian', 'Produk → kardus', 'Muat 3D', 'LIFO', 'Armada heterogen', 'Berpendingin', 'Perutean'],
  [
    ['Lee &amp; Kim (2024)', N, N, D, N, Y, Y],
    ['Gendreau dkk. (2006)', N, Y, Y, N, D, Y],
    ['Krebs dkk. (2021)', N, Y, Y, D, D, Y],
    ['Wei dkk. (2014)', N, `${Y}<sup>a</sup>`, D, `${Y}<sup>b</sup>`, N, Y],
    ['Meliani dkk. (2022)', N, Y, D, Y, D, Y],
    ['Tsao dkk. (2024)', Y, N, N, N, D, N],
    ['Liu dkk. (2024)', `${Y}<sup>c</sup>`, `${Y}<sup>d</sup>`, N, D, D, Y],
    ['<b>Penelitian ini</b>', Y, Y, Y, Y, Y, Y],
  ],
  { className: 'table table--compact' },
);

export default {
  number: '2',
  title: 'Celah Penelitian',
  slides: [
    {
      subtitle: 'tinjauan pustaka',
      body: `${review}<p class="source">Wei dkk. (2014) menjadi basis formulasi.<br>
        Liu dkk. (2024) menjadi basis pembanding integrasi pengemasan–perutean.</p>`,
    },
    {
      subtitle: 'posisi penelitian',
      body: `<div class="cols cols--60">
        <div>${matrix}
          <p class="label" style="margin-top:16px">Keterangan</p>
          <dl class="legend-list">
            <dt>${Y}</dt><dd>dikaji</dd>
            <dt>${N}</dt><dd>dinyatakan di luar cakupan</dd>
            <dt>${D}</dt><dd>tidak menjadi fokus</dd>
            <dt><sup>a</sup></dt><dd>rasio penopang 75%, aturan rapuh berbeda</dd>
            <dt><sup>b</sup></dt><dd>jumlah kendaraan per tipe tidak dibatasi</dd>
            <dt><sup>c</sup></dt><dd>pengemasan kotak → palet, bukan produk → kardus</dd>
            <dt><sup>d</sup></dt><dd>palet ke truk, tanpa LIFO dan kestabilan</dd>
          </dl></div>
        <div>
          <p class="label">Rumusan celah</p>
          <p class="lead" style="font-size:25px">Pembentukan kardus dari pesanan belum dikaji bersama pemuatan tiga dimensi,
            armada heterogen dengan kendaraan berpendingin, dan ketentuan LIFO dalam <b>satu model</b>.</p>
          <p class="small muted">Pada Wei dkk. dan Meliani dkk., jumlah dan dimensi kotak adalah masukan tetap.
            Pada distribusi farmasi, keduanya justru hasil pengemasan pesanan setiap pelanggan. Karena itu,
            keputusan pengemasan perlu dihubungkan dengan pemilihan kendaraan dan penyusunan rute.</p>
        </div></div>`,
    },
  ],
};
