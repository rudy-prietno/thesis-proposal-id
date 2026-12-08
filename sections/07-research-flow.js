// 7 Alur Penelitian — the research steps from data preparation to the final plan.

const CARD = 'fill="#fbfaf6" stroke="#b9b3a6" stroke-width="1.2"';

/** A numbered step card; `lines` are centred under the number. */
function step(x, y, w, h, number, lines, { highlight = false } = {}) {
  const top = y + h / 2 - (lines.length * 26 + 30) / 2 + 22;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"
      ${highlight ? 'fill="#e6dcc8" stroke="#a89a7c" stroke-width="1.2"' : CARD}/>
    <text x="${x + w / 2}" y="${top}" text-anchor="middle" class="flow-num">${number}</text>
    ${lines.map((l, i) => `<text x="${x + w / 2}" y="${top + 34 + i * 26}" text-anchor="middle"
      class="flow-text${highlight ? ' is-strong' : ''}">${l}</text>`).join('')}`;
}

/** Inner stage box inside step 02. */
function stage(x, y, w, h, title, text) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${CARD}/>
    <text x="${x + w / 2}" y="${y + 36}" text-anchor="middle" class="flow-text is-strong">${title}</text>
    <text x="${x + w / 2}" y="${y + 64}" text-anchor="middle" class="flow-text">${text}</text>`;
}

const arrow = (x1, y1, x2, y2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5f5a50" stroke-width="1.6" marker-end="url(#flow-arr)"/>`;

const diagram = () => `<figure class="figure research-flow">
  <svg viewBox="0 0 1424 580" role="img" aria-label="Alur penelitian dalam tujuh langkah">
    <defs><marker id="flow-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto">
      <path d="M0,1 L10,5 L0,9 z" fill="#5f5a50"/></marker></defs>

    ${step(0, 90, 311, 220, '01', ['Penyiapan data', 'dan pembentukan', 'instans'])}

    <rect x="371" y="20" width="682" height="360" rx="3" fill="#ebe8e0" stroke="#a9a293" stroke-width="1.2"/>
    <text x="712" y="62" text-anchor="middle" class="flow-num">02</text>
    <text x="712" y="96" text-anchor="middle" class="flow-text is-strong">Perancangan Metode EP–ALNS</text>
    ${stage(405, 118, 614, 100, 'Tahap 1 — EP', 'Pengemasan produk obat-obatan')}
    ${arrow(712, 218, 712, 248)}
    ${stage(405, 252, 614, 100, 'Tahap 2 — EP + ALNS', 'Pemuatan dan perutean')}

    ${step(1113, 90, 311, 220, '03', ['Uji pendahuluan', 'dan penetapan', 'parameter'])}

    ${arrow(311, 200, 369, 200)}${arrow(1053, 200, 1111, 200)}
    ${arrow(1268, 310, 1268, 408)}

    ${step(1113, 410, 311, 160, '04', ['Evaluasi pengemasan', 'dan perutean'])}
    ${step(742, 410, 311, 160, '05', ['Verifikasi', 'kelayakan solusi'])}
    ${step(371, 410, 311, 160, '06', ['Analisis', 'deskriptif hasil'])}
    ${step(0, 410, 311, 160, '07', ['Rencana distribusi', 'layak berbiaya', 'terendah'], { highlight: true })}
    ${arrow(1113, 490, 1055, 490)}${arrow(742, 490, 684, 490)}${arrow(371, 490, 313, 490)}
  </svg>
</figure>`;

export default {
  number: '7',
  title: 'Alur Penelitian',
  slides: [{ body: () => `<div style="height:100%;display:grid;align-content:center">${diagram()}</div>` }],
};
