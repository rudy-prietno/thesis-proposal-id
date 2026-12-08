// Orders and controls shared by the Stage 1 slides (8.1.1.x playback and the q comparison):
// the teaching orders, the order / recursion / η controls and small formatters.

import instance from '../data/demo-instance.js';
import n021 from '../data/demo-instance-n021.js';
import n015 from '../data/demo-instance-n015.js';
import { parsePackingInputs, makeItem } from '../engine/packing.js';

export const { catalog } = parsePackingInputs(instance);
/** Product master of the research instances (same IDs and sizes in every instance). */
export const products = new Map([instance, n021, n015].flatMap((d) => d.products.map((p) => [p.id, p])));
export const productOf = (item) => item.id.split(':')[1];

/**
 * Teaching orders, each one customer. `lines` are [product, quantity]; products come from the research catalog.
 * DEMO5  apotek: five ambient products. Without recursion only AMB-S is offered so the EP steps stay in one carton.
 * DEMO7  klinik: seven products, three refrigerated, so the whole order goes into COLD cartons.
 * DEMO10 puskesmas: ten products, three refrigerated (COLD cartons) and two fragile syrup bottles (nothing on top).
 * DEMO17 rumah sakit: seventeen ambient products, three fragile (two infusion bottles and one syrup bottle).
 */
export const DEMOS = [
  { id: 'DEMO5', label: 'Apotek · 5 produk obat', carton: 'AMB-S',
    lines: [['P269', 1], ['P101', 1], ['P075', 1], ['P301', 1], ['P259', 1]] },
  { id: 'DEMO7', label: 'Klinik · 7 produk obat, 3 berpendingin',
    lines: [['P303', 1], ['P305', 2], ['P307', 2], ['P283', 2], ['P245', 1], ['P029', 1], ['P259', 1]] },
  { id: 'DEMO10', label: 'Puskesmas · 10 produk obat, 3 berpendingin, 2 mudah pecah',
    lines: [['P303', 1], ['P305', 1], ['P307', 2], ['P013', 1], ['P105', 1], ['P029', 2], ['P033', 1], ['P035', 1],
      ['P173', 1], ['P238', 1]] },
  { id: 'DEMO17', label: 'Rumah sakit · 17 produk obat, 3 mudah pecah',
    lines: [['P058', 1], ['P302', 1], ['P013', 1], ['P029', 2], ['P033', 1], ['P035', 1], ['P075', 1], ['P101', 1],
      ['P173', 1], ['P238', 2], ['P245', 1], ['P259', 1], ['P269', 1], ['P271', 1], ['P278', 1], ['P283', 1], ['P301', 1]] },
];

/** Units and offered catalog for a teaching order. */
export function orderFor(id, recursive) {
  const demo = DEMOS.find((d) => d.id === id) ?? DEMOS[0];
  const items = demo.lines.flatMap(([pid, qty], row) => {
    const p = products.get(pid);
    return Array.from({ length: qty }, (_, j) =>
      makeItem(`Contoh:${pid}:${row + 1}:${j + 1}`, 'Contoh', [p.L, p.W, p.H], p.grams, p.fragile, p.cold));
  });
  if (recursive || !demo.carton) return { items, cartons: catalog };
  return { items, cartons: catalog.filter((c) => c.id === demo.carton),
    note: `Contoh ini hanya memakai ${demo.carton} agar langkah EP mudah diikuti.` };
}

export const etaText = (eta) => eta.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** η is a utilisation share in [0, 1]; an empty or invalid entry keeps the previous value. */
export function parseEta(text, fallback) {
  const v = Number(String(text).replace(',', '.'));
  return Number.isFinite(v) && text !== '' ? Math.min(1, Math.max(0, v)) : fallback;
}

/** Order select plus the recursion switch with its η input; `o` holds customer, recursive, eta. */
export function orderControlsHtml(o, { customer = true, recursion = true } = {}) {
  const options = DEMOS.map((d) => `<option value="${d.id}" ${o.customer === d.id ? 'selected' : ''}>${d.label}</option>`).join('');
  return [
    customer && `<label class="field">Pesanan <select name="customer">${options}</select></label>`,
    recursion && `<span class="field"><label class="field"><input type="checkbox" name="recursive" ${o.recursive ? 'checked' : ''}> rekursi</label>
      <label class="field" title="Ambang pemanfaatan volume kardus, 0–1">η =
      <input type="text" inputmode="decimal" name="eta" value="${o.eta.toFixed(2)}" ${o.recursive ? '' : 'disabled'}></label></span>`,
  ].filter(Boolean).join('');
}

/** Apply a change event from orderControlsHtml to `o`; returns true when the order or recursion changed. */
export function applyOrderControl(o, target, bar) {
  if (target.name === 'customer') o.customer = target.value;
  else if (target.name === 'recursive') {
    o.recursive = target.checked;
    bar.querySelector('[name=eta]').disabled = !target.checked;
  } else if (target.name === 'eta') {
    o.eta = parseEta(target.value, o.eta);
    target.value = o.eta.toFixed(2);
  } else return false;
  return true;
}

/** "2× AMB-S, AMB-M": carton types in opening order with their counts (anything with a `kind`). */
export const countKinds = (boxes) => {
  const counts = new Map();
  for (const b of boxes) counts.set(b.kind.id, (counts.get(b.kind.id) || 0) + 1);
  return [...counts].map(([id, n]) => (n > 1 ? `${n}× ${id}` : id)).join(', ');
};

const innerVolume = (cardboards) => cardboards.reduce((s, c) => s + c.kind.volume, 0);

/**
 * Pick one q setting for an order. `runs` are packCustomerOrder results listed in the fixed configuration order
 * (FF-wall, FF-layer, FF-column, BF). Criteria, compared one after another:
 *   1. every unit packed;
 *   2. highest carton volume utilisation; the units are the same, so this is the smallest Σ inner volume
 *      (integer mm³, compared exactly);
 *   3. still equal: the earlier setting in the fixed order.
 * Returns the winner index and the indices that tie with it on criteria 1–2.
 */
export function recommendSetting(runs) {
  const keys = runs.map((r, i) => [r.complete ? 0 : 1, r.complete ? innerVolume(r.cardboards) : Infinity, i]);
  const best = keys.reduce((a, b) => (b[0] < a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a));
  const tied = keys.filter((k) => k[0] === best[0] && k[1] === best[1]).map((k) => k[2]);
  return { index: best[2], tied, complete: best[0] === 0 };
}
