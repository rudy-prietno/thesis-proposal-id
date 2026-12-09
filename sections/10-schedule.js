// 10 Jadwal Penelitian — Bab IV (jadwal-penelitian.tex, Tabel Jadwal penelitian): seven activities with their measurable
// targets, start and end dates, drawn as a timeline from late October 2026 to mid January 2027. Exams (proposal, seminar,
// thesis defence) are the accent bars; the proposal exam is this presentation.

const DAY = 86400000;
const START = Date.UTC(2026, 9, 26);   // Monday 26 Oct 2026
const END = Date.UTC(2027, 0, 18);     // Monday 18 Jan 2027 (exclusive)
const SPAN = (END - START) / DAY;      // 84 days = 12 weeks
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const d = (y, mo, day) => Date.UTC(y, mo - 1, day);
const pos = (t) => ((t - START) / DAY / SPAN) * 100;
const short = (t) => { const x = new Date(t); return `${x.getUTCDate()} ${MONTHS_ID[x.getUTCMonth()]}`; };

// [kegiatan, target terukur, awal, akhir, ujian?]
const ROWS = [
  ['Kajian pustaka dan penyusunan proposal', 'Proposal tersusun, diperbaiki sesuai masukan pembimbing, dan didaftarkan paling lambat 3 Des 2026.',
    d(2026, 10, 27), d(2026, 11, 24)],
  ['Akuisisi data dan implementasi', '210 instans terbentuk dan tervalidasi; kode EP, ALNS, dan pemeriksaan muatan 3D terverifikasi.',
    d(2026, 11, 25), d(2026, 12, 8)],
  ['Sidang proposal', 'Proposal dipresentasikan dan disetujui penguji.', d(2026, 12, 7), d(2026, 12, 11), 'now'],
  ['Pengujian dan analisis', 'Pemilihan parameter (3.600 pelaksanaan ALNS), pengemasan 12 konfigurasi pada 135 instans, dan pembandingan dua kelompok (3.600 pengulangan ALNS pada 45 instans) selesai dan dianalisis; seminar didaftarkan paling lambat 17 Des 2026.',
    d(2026, 12, 7), d(2026, 12, 17)],
  ['Seminar tesis', 'Hasil penelitian dipresentasikan di hadapan tiga dosen penilai.', d(2026, 12, 21), d(2026, 12, 23), 'exam'],
  ['Penyusunan naskah tesis', 'Naskah direvisi sesuai masukan seminar, disetujui pembimbing, dan didaftarkan paling lambat 7 Jan 2027.',
    d(2026, 12, 24), d(2027, 1, 7)],
  ['Sidang tesis', 'Tesis berhasil dipertahankan di hadapan dewan penguji.', d(2027, 1, 11), d(2027, 1, 15), 'exam'],
];

// Month bands and week ticks of the timeline header.
const MONTHS = [[d(2026, 10, 26), d(2026, 11, 1), 'Okt'], [d(2026, 11, 1), d(2026, 12, 1), 'November 2026'],
  [d(2026, 12, 1), d(2027, 1, 1), 'Desember 2026'], [d(2027, 1, 1), END, 'Januari 2027']];
const WEEKS = Array.from({ length: SPAN / 7 }, (_, i) => START + i * 7 * DAY);

const grid = () => WEEKS.slice(1).map((w) => `<i class="jp-grid" style="left:${pos(w)}%"></i>`).join('');

const bar = ([, , a, b, kind]) => `<div class="jp-track">${grid()}
  <span class="jp-bar ${kind ? `jp-bar--${kind}` : ''}" style="left:${pos(a)}%;width:${pos(b + DAY) - pos(a)}%"></span></div>`;

export default {
  number: '10',
  title: 'Jadwal Penelitian',
  slides: [{
    body: () => `<div class="jp">
      <p class="rwm-lead">Jadwal disusun berdasarkan jadwal ujian tugas akhir Program Studi pada semester gasal 2026/2027:
        sidang proposal, seminar tesis, dan sidang tesis.</p>
      <table class="jp-table">
        <colgroup><col class="jp-c-no"><col class="jp-c-act"><col class="jp-c-date"><col></colgroup>
        <thead>
          <tr><th rowspan="2">No.</th><th rowspan="2">Kegiatan dan target terukur</th><th rowspan="2">Waktu</th>
            <th class="jp-head"><div class="jp-months">${MONTHS.map(([a, b, name]) =>
              `<span style="left:${pos(a)}%;width:${pos(b) - pos(a)}%">${name}</span>`).join('')}</div></th></tr>
          <tr><th class="jp-head"><div class="jp-weeks">${WEEKS.map((w) =>
            `<span style="left:${pos(w)}%;width:${(7 / SPAN) * 100}%">${new Date(w).getUTCDate()}</span>`).join('')}</div></th></tr>
        </thead>
        <tbody>${ROWS.map((r, i) => `<tr class="${r[4] ? `is-${r[4]}` : ''}">
          <td class="jp-no">${i + 1}</td>
          <td><b>${r[0]}</b>${r[4] === 'now' ? '<em class="jp-tag">presentasi ini</em>' : ''}<small>${r[1]}</small></td>
          <td class="jp-date">${short(r[2])} –<br>${short(r[3])}${r[3] >= d(2027, 1, 1) ? ' 2027' : ''}</td>
          <td class="jp-cell">${bar(r)}</td></tr>`).join('')}</tbody>
      </table>
      <div class="jp-foot">
        <span class="jp-key"><i class="jp-bar"></i>Kegiatan penelitian</span>
        <span class="jp-key"><i class="jp-bar jp-bar--exam"></i>Periode ujian</span>
        <span class="jp-note">Tanggal ujian adalah rentang periode ujian; tanggal pelaksanaan ditetapkan Program Studi.
          Bila seminar tesis bergeser ke 11–15 Jan 2027, sidang tesis menjadi 25–29 Jan 2027.</span>
      </div>
    </div>`,
  }],
};
