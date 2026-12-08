// 3 Rumusan Masalah — source: Bab I §1.2.


// ------------------------------------------------- conceptual illustration
// Same 100 products, same carton size: 35/35/30 needs three cartons and a larger
// vehicle; 50/50 needs two cartons and a smaller one. One small square = 5 products.

const KRAFT = '#e6d3ae';
const KRAFT_EDGE = '#9a7748';
const PRODUCT_COLORS = ['#4e79a7', '#76b7b2', '#b07aa1'];

function carton(x, y, products) {
  const squares = Array.from({ length: products / 5 }, (_, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    return `<rect x="${x + 25 + col * 21}" y="${y + 18 + row * 21}" width="16" height="16"
      fill="${PRODUCT_COLORS[i % 3]}" opacity="0.85"/>`;
  }).join('');
  return `<rect x="${x}" y="${y}" width="150" height="92" fill="${KRAFT}" stroke="${KRAFT_EDGE}" stroke-width="1.2"/>
    ${squares}<text x="${x + 75}" y="${y + 80}" text-anchor="middle" class="ill-small">${products} produk</text>`;
}

/** Side view on a common ground line: cargo body holding `n` cartons, cab at the front (right). */
function vehicle(cx, ground, n) {
  const large = n >= 3;
  const height = large ? 104 : 82;      // larger vehicle: taller and longer body
  const cabHeight = large ? 78 : 64;
  const cargo = n * 100 + (n + 1) * 14;
  const x = cx - (cargo + 86) / 2;
  const top = ground - height;
  const boxes = Array.from({ length: n }, (_, i) =>
    `<rect x="${x + 14 + i * 114}" y="${ground - 66}" width="100" height="60" fill="${KRAFT}" stroke="${KRAFT_EDGE}"/>`).join('');
  const cab = x + cargo + 6;
  const cabTop = ground - cabHeight;
  return `<rect x="${x}" y="${top}" width="${cargo}" height="${height}" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.4"/>
    ${boxes}
    <path d="M${cab},${cabTop} h52 l28,${cabHeight * 0.44} V${ground} h-80 z" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.4"/>
    <rect x="${cab + 14}" y="${cabTop + 10}" width="34" height="${cabHeight * 0.26}" fill="none" stroke="var(--ink)"/>
    <line x1="${x - 6}" y1="${ground + 3}" x2="${cab + 86}" y2="${ground + 3}" stroke="var(--ink)" stroke-width="3"/>
    ${[x + 46, x + cargo - 40, cab + 50].map((wx) =>
      `<circle cx="${wx}" cy="${ground + 12}" r="14" fill="var(--ink)"/><circle cx="${wx}" cy="${ground + 12}" r="5" fill="var(--paper)"/>`).join('')}`;
}

function side(cx, title, loads, size, cost, tone) {
  const width = loads.length * 150 + (loads.length - 1) * 20;
  const cartons = loads.map((p, i) => carton(cx - width / 2 + i * 170, 44, p)).join('');
  return `<text x="${cx}" y="22" text-anchor="middle" class="ill-title">${title}</text>
    ${cartons}
    <text x="${cx}" y="170" text-anchor="middle" class="ill-count">${loads.length} kardus</text>
    <line x1="${cx}" y1="180" x2="${cx}" y2="200" stroke="var(--ink-2)" marker-end="url(#arr)"/>
    ${vehicle(cx, 316, loads.length)}
    <text x="${cx}" y="364" text-anchor="middle" class="ill-label">${size}</text>
    <text x="${cx}" y="392" text-anchor="middle" class="ill-cost" fill="${tone}">${cost}</text>`;
}

const packingIllustration = () => `<figure class="figure illustration">
  <svg viewBox="0 0 1424 404" role="img" aria-label="Ilustrasi pengemasan kurang efisien dan teroptimasi">
    <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
      <path d="M0,1 L10,5 L0,9 z" fill="#474a52"/></marker></defs>
    ${side(356, 'Pengemasan kurang efisien', [35, 35, 30], 'Kendaraan lebih besar', 'Potensi biaya lebih tinggi', 'var(--fail)')}
    <line x1="712" y1="8" x2="712" y2="396" stroke="var(--rule-strong)" stroke-dasharray="4 5"/>
    ${side(1068, 'Pengemasan teroptimasi', [50, 50], 'Kendaraan lebih kecil', 'Potensi biaya lebih rendah', 'var(--pass)')}
  </svg>
  <figcaption>Pilihan kendaraan tetap bergantung pada kelayakan muatan dan biaya.</figcaption>
</figure>`;

export default {
  number: '3',
  title: 'Rumusan Masalah',
  slides: [
    {
      body: `<p class="lead" style="max-width:none;font-size:24px;margin-bottom:10px">Pengemasan produk obat-obatan yang kurang efisien
          berpotensi meningkatkan kebutuhan ruang muat kendaraan dan total biaya distribusi.</p>
        <div class="band">100 produk obat-obatan yang sama · ukuran kardus sama</div>
        ${packingIllustration()}
        <p class="label" style="margin-top:12px">Dua submasalah yang saling berkaitan</p>
        <div class="link">
          <div class="link__item"><span class="link__num">1</span><div><b>Pengemasan produk obat-obatan</b> — mengoptimalkan
            pemanfaatan volume kardus.</div></div>
          <div class="link__mid">
            <div class="link__arrow link__arrow--fwd">kardus yang dihasilkan menjadi masukan:<br>jumlah, ukuran, berat, rapuh, perlu dingin</div>
            <div class="link__arrow link__arrow--back">total biaya distribusi menjadi<br>dasar evaluasi hasil pengemasan</div>
          </div>
          <div class="link__item"><span class="link__num">2</span><div><b>Pemilihan kendaraan dan perutean</b> berdasarkan hasil
            pengemasan, untuk meminimalkan total biaya distribusi dengan memenuhi kendala pemuatan tiga dimensi.</div></div>
        </div>`,
    },
  ],
};
