// The three instances offered on every ALNS slide (8.2.1–8.2.7). All come from ep-alns and are verified by
// tests/verify_engine.sh. The X0 notes are checked there too (strategy that gives X0 and the vehicles it uses).
import sim from './demo-instance.js';
import n021 from './demo-instance-n021.js';
import n015 from './demo-instance-n015.js';

/** Customers, distinct products ordered (and how many of them are refrigerated) and units in primary packs. */
function summary(data) {
  const products = new Map(data.products.map((p) => [p.id, p]));
  const ordered = new Set(data.orders.map((o) => o.product));
  return {
    customers: data.customers.filter((c) => c.id !== '0').length,
    products: ordered.size,
    cold: [...ordered].filter((id) => products.get(id).cold).length,
    units: data.orders.reduce((s, o) => s + o.quantity, 0),
  };
}

export const INSTANCES = [
  { key: 'sim', data: sim, name: 'Contoh 25 pelanggan', x0: 'X₀ hanya van; kedua strategi sama' },
  { key: 'n021', data: n021, name: 'N025-021', x0: 'X₀ motor + van, dari strategi pertama' },
  { key: 'n015', data: n015, name: 'N025-015', x0: 'X₀ van, dari strategi kedua (lebih murah)' },
].map((r, i) => ({ ...r, no: i + 1, ...summary(r.data) }));

export const DEFAULT_INSTANCE = 'sim';
export const instanceInfo = (key) => INSTANCES.find((r) => r.key === key) ?? INSTANCES[0];
export const instanceData = (key) => instanceInfo(key).data;

/** Button text: "57 produk obat, 5 berpendingin" */
export const instanceProducts = (r) => `${r.products} produk obat, ${r.cold} berpendingin`;

/** Detail line: "25 pelanggan · 818 unit · X₀ motor + van, dari strategi pertama" */
export const instanceDetail = (r) => `${r.customers} pelanggan · ${r.units.toLocaleString('id-ID')} unit · ${r.x0}`;
