// Display formatting shared by the simulations (Indonesian number format).

export const fmtPoint = (p) => `(${p.join(', ')})`;
export const fmtSize = (s) => s.join('×');
export const litres = (mm3) => `${(mm3 / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} L`;
export const percent = (v, digits = 1) => `${(v * 100).toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
export const rupiah = (v, digits = 0) =>
  `${v < 0 ? '−' : ''}Rp${Math.abs(v).toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const km = (v) => `${v.toLocaleString('id-ID', { maximumFractionDigits: 2 })} km`;
export const fixed = (v, digits = 3) => v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Feasibility checks, in the order and wording of the slide "item pemeriksaan kelayakan". */
export const CHECK_ORDER = ['boundary', 'non_overlap', 'orientation', 'full_support', 'fragility'];
export const CHECK_LABELS = {
  boundary: { short: 'batas', long: 'Batas dimensi kardus' },
  non_overlap: { short: 'tumpang tindih', long: 'Tumpang tindih' },
  orientation: { short: 'orientasi', long: 'Orientasi produk' },
  full_support: { short: 'penopang', long: 'Penopang penuh' },
  fragility: { short: 'rapuh', long: 'Kerapuhan' },
};
