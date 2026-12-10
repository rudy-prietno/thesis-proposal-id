// 8.1.2 Best Fit — scoring rule (Bab III, pengemasan-pemuatan-ep.tex, lines 95–113).
// Slide 1: the three ordered criteria with their formulas, and why they come in this order (wording from the draft,
//          plus the Crainic et al. 2008 sentence the draft relies on).
// Slide 2: one illustrative case that goes through all three criteria, with two open AMB-M cartons (front view).
//          Checked with the EP engine (selectPlacement, best/wall, AMB-M in cm): carton 1 has exactly the EPs
//          (20,0,0) and (0,0,12); 20×20×15 does not fit carton 1; free volume 16 350 vs 17 550; both EPs score
//          10 800 and (20,0,0) is chosen.
import { eq, m, tex } from '../../../../src/deck/markup.js';
import instance from '../../../../src/data/demo-instance.js';

const num = (v) => v.toLocaleString('id-ID');
const vol = ([l, w, h]) => l * w * h;

// ------------------------------------------------------------------ example (cm, length × width × height)
// An order without cold products, so G_c = the whole catalog; every new carton opens as AMB-M, the largest type
// in G_c that holds the product. Best Fit then chooses among the cartons that are already open.
const CARTON = { type: 'AMB-M', size: [35, 30, 23] };
const NEW = [10, 10, 6]; // square base, so 0° and 90° give the same size
const BOXES = [
  { id: '1', content: [20, 30, 12], fill: '#8fa9c2', stroke: '#5d7a96', name: 'produk biru',
    points: [{ id: 'A', at: [20, 0, 0], where: 'di samping' }, { id: 'B', at: [0, 0, 12], where: 'di atas' }] },
  { id: '2', content: [20, 20, 15], fill: '#d6ae84', stroke: '#a77d52', name: 'produk cokelat', points: [] },
];

const free = BOXES.map((b) => ({ ...b, value: vol(CARTON.size) - vol(b.content) - vol(NEW) }));
const fuller = free.reduce((a, b) => (b.value < a.value ? b : a));
const before = fuller.content; // arrangement size before the new product: the content sits at the origin
const scored = fuller.points.map((p) => {
  const dims = [0, 1, 2].map((d) => ({ before: before[d], from: p.at[d], add: NEW[d], value: Math.max(before[d], p.at[d] + NEW[d]) }));
  return { ...p, dims, score: vol(dims.map((d) => d.value)) };
});
const lowest = Math.min(...scored.map((p) => p.score));
const tied = scored.filter((p) => p.score === lowest);
// Criterion 3 within one carton: smaller z, then x, then y.
const chosen = [...tied].sort((a, b) => a.at[2] - b.at[2] || a.at[0] - b.at[0] || a.at[1] - b.at[1])[0];

/** Front view (x right, z up) of one open carton with its content and, for the fuller carton, the candidate positions. */
function frontView(x0, box) {
  const s = 5;
  const base = 148;
  const [L, , H] = CARTON.size;
  const X = (x) => x0 + x * s;
  const Z = (z) => base - z * s;
  const rect = (x, z, w, h, attrs) => `<rect x="${X(x)}" y="${Z(z + h)}" width="${w * s}" height="${h * s}" ${attrs}/>`;
  const [cl, , ch] = box.content;
  const isFuller = box.id === fuller.id;
  const ghosts = isFuller ? scored.map((p) => {
    const pick = p === chosen;
    const tone = pick ? '#b8461b' : '#7a756b';
    return `${rect(p.at[0], p.at[2], NEW[0], NEW[2], `fill="${pick ? '#f3e1d6' : '#fbfaf6'}" stroke="${tone}" stroke-width="1.6" stroke-dasharray="4 3"`)}
      <text x="${X(p.at[0] + NEW[0] / 2)}" y="${Z(p.at[2] + NEW[2] / 2) + 5}" text-anchor="middle" class="bf-top__pt" fill="${tone}">${p.id}</text>`;
  }).join('') : '';
  return `<text x="${X(0)}" y="16" class="bf-top__title">Kardus ${box.id} · ${CARTON.type}${isFuller ? ' · lebih penuh' : ''}</text>
    ${rect(0, 0, L, H, 'fill="#fbfaf6" stroke="#5f5a50" stroke-width="1.2"')}
    ${rect(0, 0, cl, ch, `fill="${box.fill}" stroke="${box.stroke}"`)}
    <text x="${X(cl / 2)}" y="${Z(ch / 2) + 4}" text-anchor="middle" class="bf-top__size">${box.content.join('×')}</text>
    ${ghosts}
    <text x="${X(L)}" y="${base + 16}" text-anchor="end" class="bf-top__axis">x →</text>
    <text x="${X(0) - 6}" y="${Z(H) + 10}" text-anchor="end" class="bf-top__axis">z ↑</text>`;
}

const figure = () => `<svg viewBox="0 0 460 170" class="bf-top" role="img"
    aria-label="Tampak depan dua kardus AMB-M yang sudah terbuka; di kardus 1 ada dua calon posisi, A di samping dan B di atas">
    ${frontView(24, BOXES[0])}${frontView(262, BOXES[1])}
  </svg>`;

const times = (dims) => dims.join(' × ');
const dotted = (dims) => dims.join(' · ');
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** One sentence per line. */
const lines = (...items) => items.map((t) => `<span class="bf-facts__line">${t}</span>`).join('');

/**
 * One step as a table read top to bottom: each row is one term of the formula (symbol above, meaning below),
 * each column one compared option; a cell shows the arithmetic (small) and its value. The last row is the result.
 */
function stepTable(columns, rows, total, bestIndex) {
  const cell = ({ calc, value }) => `<td>${calc ? `<span class="bf-t__calc">${calc}</span>` : ''}<span class="bf-t__val">${value}</span></td>`;
  const head = columns.map((c, i) => `<th class="${i === bestIndex ? 'is-best' : ''}">${c}</th>`).join('');
  const body = rows.map((r) => `<tr><th scope="row">${tex(r.symbol)}<span class="bf-t__label">${r.label}</span></th>${r.cells.map(cell).join('')}</tr>`).join('');
  const sum = `<tr class="bf-t__total"><th scope="row">${tex(total.symbol)}<span class="bf-t__label">${total.label}</span></th>
    ${total.cells.map((c, i) => `<td class="${i === bestIndex ? 'is-best' : ''}">${c.calc ? `<span class="bf-t__calc">${c.calc}</span>` : ''}<span class="bf-t__val">${c.value}</span></td>`).join('')}</tr>`;
  return `<table class="bf-t"><thead><tr><th></th>${head}</tr></thead><tbody>${body}${sum}</tbody></table>`;
}

/**
 * The five carton types of the research catalog (inner size in cm), by decreasing inner volume as the engine tries
 * them (ties by id). The order here has no cold product, so G_c is the whole catalog (proposal p. 20, 31); a new carton is
 * tried by decreasing inner volume, and AMB-M (24,15 L) is the largest that holds the product, so it opens.
 * COLD types are allowed but not chosen.
 */
const catalogTable = () => {
  const types = [...instance.cardboards]
    .map((c) => ({ id: c.id, cold: Boolean(c.reefer), size: [c.L, c.W, c.H].map((v) => v / 10) }))
    .sort((x, y) => vol(y.size) - vol(x.size) || x.id.localeCompare(y.id));
  const cls = (t) => (t.id === CARTON.type ? 'is-best' : '');
  return `<table class="bf-cat"><thead><tr><th>Katalog kardus</th>${types.map((t) => `<th class="${cls(t)}">${t.id}</th>`).join('')}</tr></thead>
    <tbody><tr><th scope="row">Ukuran dalam (cm)</th>${types.map((t) => `<td class="${cls(t)}">${t.size.join('×')}</td>`).join('')}</tr>
      <tr><th scope="row">Volume dalam (L)</th>${types.map((t) => `<td class="${cls(t)}">${(vol(t.size) / 1000).toLocaleString('id-ID')}</td>`).join('')}</tr>
      <tr><th scope="row">Pesanan ini</th>${types.map((t) => `<td class="${cls(t)}">${t.id === CARTON.type ? 'dibuka' : 'boleh'}</td>`).join('')}</tr></tbody></table>`;
};

function exampleSlide() {
  const other = free.find((b) => b !== fuller);
  const step1 = `<div class="bf-step"><p class="bf-step__head"><span>1</span>Pilih kardus · volume kosong</p>
      ${stepTable(free.map((b) => `Kardus ${b.id}`), [
        { symbol: 'L_bW_bH_b', label: 'volume kardus', cells: free.map(() => ({ calc: dotted(CARTON.size), value: num(vol(CARTON.size)) })) },
        { symbol: '\\sum l_jw_jh_j', label: 'produk yang sudah ada', cells: free.map((b) => ({ calc: dotted(b.content), value: num(vol(b.content)) })) },
        { symbol: 'l_iw_ih_i', label: 'produk baru', cells: free.map(() => ({ calc: dotted(NEW), value: num(vol(NEW)) })) },
      ], { symbol: 'V^{\\mathrm{kos}}', label: 'baris 1 − 2 − 3', cells: free.map((b) => ({ value: num(b.value) })) },
      free.indexOf(fuller))}
      <p class="bf-step__result">→ ${num(fuller.value)} &lt; ${num(other.value)}: kardus ${fuller.id} dipilih (lebih penuh)</p>
      <p class="bf-step__note">Posisi ${scored.map((p) => p.id).join(' dan ')} di kardus ${fuller.id} sama-sama ${num(fuller.value)},
        karena rumus ini tidak memakai letak produk.</p></div>`;
  const step2 = `<div class="bf-step"><p class="bf-step__head"><span>2</span>Pilih posisi di kardus ${fuller.id} · ukuran susunan</p>
      <p class="bf-step__note">Sebelum produk baru masuk: ${m`\ell^{\mathrm{sus}}=${before[0]},\ w^{\mathrm{sus}}=${before[1]},\ h^{\mathrm{sus}}=${before[2]}`}</p>
      ${stepTable(scored.map((p) => `${p.id} (${p.at.join(', ')})`), ['panjang', 'lebar', 'tinggi'].map((label, d) => ({
        symbol: `\\max\\{${['\\ell', 'w', 'h'][d]}^{\\mathrm{sus}},\\,${'xyz'[d]}_e+${'lwh'[d]}_{ir}\\}`, label,
        cells: scored.map((p) => ({ calc: m`\max\{${p.dims[d].before},\,${p.dims[d].from}{+}${p.dims[d].add}\}`, value: p.dims[d].value })),
      })), { symbol: 'V^{\\mathrm{sus}}', label: 'panjang × lebar × tinggi',
        cells: scored.map((p) => ({ calc: dotted(p.dims.map((d) => d.value)), value: num(p.score) })) },
      tied.length === 1 ? scored.indexOf(tied[0]) : -1)}
      <p class="bf-step__result">→ ${tied.length > 1 ? `${tied.map((p) => p.id).join(' dan ')} sama-sama ${num(lowest)}: lanjut ke langkah 3` : `${tied[0].id} dipilih`}</p></div>`;
  // Step 3: the fixed tie-break order of the draft, row by row; the first row that differs decides, later rows are skipped.
  const [a, b] = tied;
  const keys = [
    { name: 'Urutan kardus dibuka', of: () => fuller.id },
    { name: m`z_e`, hint: 'ketinggian titik', of: (p) => p.at[2] },
  ];
  const later = `${m`x_e`}, ${m`y_e`}, orientasi`; // checked only if z_e ties
  const decider = keys.findIndex((k) => k.of(a) !== k.of(b));
  const winner = chosen;
  const ruleRows = keys.map((k, i) => {
    const state = i < decider ? 'same' : i === decider ? 'decide' : 'skip';
    const verdict = { same: 'sama → lanjut', decide: `${winner.id} lebih kecil → berhenti`, skip: 'tidak diperiksa' }[state];
    return `<tr class="bf-t--${state}"><th scope="row">${k.name}${k.hint ? ` <span class="bf-t__hint">${k.hint}</span>` : ''}
        <span class="bf-t__label">${verdict}</span></th>
      <td><span class="bf-t__val">${k.of(a)}</span></td><td><span class="bf-t__val">${k.of(b)}</span></td></tr>`;
  }).join('') + `<tr class="bf-t--skip"><th scope="row">${later}<span class="bf-t__label">tidak diperiksa</span></th><td></td><td></td></tr>`;
  const step3 = `<div class="bf-step"><p class="bf-step__head"><span>3</span>Nilai masih sama · aturan tetap</p>
      <p class="bf-step__note">Diperiksa dari atas; baris pertama yang berbeda menentukan pilihan.</p>
      <table class="bf-t"><thead><tr><th></th><th>${a.id} (${a.at.join(', ')})</th><th>${b.id} (${b.at.join(', ')})</th></tr></thead>
        <tbody>${ruleRows}
          <tr class="bf-t__total"><th scope="row">Terpilih</th><td class="is-best"><span class="bf-t__val">${winner.id}</span></td><td><span class="bf-t__val">—</span></td></tr>
        </tbody></table>
      <p class="bf-step__result">→ ${winner.id} (${winner.at.join(', ')}) dipilih: lebih rendah, di lantai kardus</p></div>`;
  const [blue, tan] = BOXES;
  return `<div class="bf-case">
      <div class="bf-case__top"><div>${figure()}${catalogTable()}
          <p class="bf-cat__note">${lines('Pesanan tanpa produk dingin: semua jenis boleh, AMB maupun COLD.',
            `Kardus baru dibuka dengan volume dalam terbesar yang memuat produk, yaitu ${CARTON.type}.`)}</p></div>
        <dl class="bf-facts">
          <dt>Urutan produk</dt><dd>${lines('Volume menurun:',
            `${blue.name} ${times(blue.content)} → ${tan.name} ${times(tan.content)} → produk baru ${times(NEW)}.`)}</dd>
          <dt>Kardus 2 dibuka</dt><dd>${lines(`${capitalize(tan.name)} tidak muat di kardus 1.`,
            `Di atas produk biru: ${blue.content[2]} + ${tan.content[2]} = ${blue.content[2] + tan.content[2]} &gt; tinggi ${CARTON.size[2]}.`,
            `Di sampingnya: ${blue.content[0]} + ${tan.content[0]} = ${blue.content[0] + tan.content[0]} &gt; panjang ${CARTON.size[0]}.`,
            'Produk hanya boleh diputar horizontal, tidak direbahkan.')}</dd>
          <dt>Produk baru</dt><dd>${lines('Muat di kedua kardus.', 'Calon posisi di kardus 1:',
            ...scored.map((p, i) => `${p.id} (${p.at.join(', ')}) ${p.where} ${blue.name}${i < scored.length - 1 ? ',' : '.'}`))}</dd>
        </dl>
      </div>
      <div class="bf-case__steps">${step1}${step2}${step3}</div>
    </div>`;
}

// ------------------------------------------------------------------ slides
const question = (title, text, formula) =>
  `<li><b>${title}</b><span>${text}</span>${formula ? `<div class="bf-eq">${formula}</div>` : ''}</li>`;

export default {
  number: '8.1.2',
  title: 'Best Fit (BF)',
  slides: [{
    subtitle: 'fungsi penilaian',
    body: () => `<p class="lead" style="max-width:none;font-size:23px;margin-bottom:18px">First Fit mengambil posisi layak
        <b>pertama</b>. Best Fit menilai <b>semua</b> posisi layak di semua kardus yang terbuka, lalu memilih yang terbaik
        dengan tiga pertanyaan berikut, diperiksa berurutan.</p>
      <div class="cols bf-layout">
        <ol class="ffd-steps bf-questions">
          ${question('Kardus mana yang paling penuh?',
            'Hitung volume kosong kardus setelah produk dimasukkan. Pilih yang terkecil.',
            eq`V_b^{\mathrm{kos}}(i)=L_bW_bH_b-\sum_{j\in J_b}l_jw_jh_j-l_iw_ih_i`)}
          ${question('Posisi mana yang paling rapat?',
            'Di antara posisi yang lolos pertanyaan 1, hitung hasil kali panjang, lebar, dan tinggi susunan, diukur dari titik (0, 0, 0) sampai ujung terjauh produk. Pilih yang terkecil.',
            eq`\begin{aligned}V_b^{\mathrm{sus}}(i,e,r)={}&\max\{\ell_b^{\mathrm{sus}},x_e+l_{ir}\}\\&\times\max\{w_b^{\mathrm{sus}},y_e+w_{ir}\}\\&\times\max\{h_b^{\mathrm{sus}},z_e+h_{ir}\}\end{aligned}`)}
          ${question('Jika nilainya masih sama?',
            'Pilih kardus yang dibuka lebih dulu, lalu titik dengan z, x, y terkecil, lalu orientasi 0° sebelum 90°.')}
        </ol>
        <div class="bf-why">
          <p class="label label--accent">Mengapa urutannya begini</p>
          <div><b>Pertanyaan 1 memilih kardus.</b> Volume kosong hanya bergantung pada isi kardus, bukan letak produk.
            Karena itu semua posisi di dalam satu kardus bernilai sama.
            <blockquote>“Moreover, each EP in the bin has the same merit value.”
              <cite>Crainic dkk. (2008, hlm. 373)</cite></blockquote></div>
          <div><b>Pertanyaan 2 memilih posisi.</b> Perbedaan posisi dinilai dari panjang, lebar, dan tinggi susunan setelah
            penempatan. Nilai yang lebih kecil berarti produk lebih rapat ke pojok kardus.</div>
          <div><b>Pertanyaan 3 memastikan hanya satu pilihan.</b> Setiap kriteria berikutnya digunakan hanya jika kriteria
            sebelumnya menghasilkan nilai yang sama.</div>
          <p class="tiny">Penggunaan volume kosong dan ukuran susunan sebagai fungsi penilaian dibahas oleh Crainic, Perboli,
            dan Tadei (2008), <i>INFORMS Journal on Computing</i> 20(3), 368–384.</p>
        </div>
      </div>`,
  }, {
    subtitle: 'contoh penerapan',
    body: exampleSlide,
  }],
};
