// Colour rules shared by the 3D and SVG views.

/** Categorical colours (Tableau 10): products in a carton, vehicles on a map. */
export const CATEGORICAL = ['#4e79a7', '#f28e2b', '#59a14f', '#e15759', '#76b7b2',
  '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac'];

export const categorical = (i) => CATEGORICAL[i % CATEGORICAL.length];

/** Stable colour per key in first-seen order. */
export function colorMap(keys) {
  const map = new Map();
  for (const key of keys) if (!map.has(key)) map.set(key, categorical(map.size));
  return map;
}

// Sequential ramp for visit order: first stop (unloaded first) warm, last stop cool.
const RAMP = ['#b8461b', '#d98a4e', '#e3c79a', '#9fbfc9', '#4f86a3', '#24506b'];

const hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** t in [0, 1] → colour on the visit-order ramp. */
export function ramp(t) {
  const x = Math.min(Math.max(t, 0), 1) * (RAMP.length - 1);
  const i = Math.min(Math.floor(x), RAMP.length - 2);
  const a = hex(RAMP[i]);
  const b = hex(RAMP[i + 1]);
  return toHex(a.map((v, k) => v + (b[k] - v) * (x - i)));
}

export const visitColor = (index, count) => ramp(count > 1 ? index / (count - 1) : 0);

export const STATUS = { pass: 0x2f6f4f, fail: 0xa8322b, accent: 0xb8461b, ink: 0x17191e, muted: 0x9a9890 };
