// Small isometric and flat SVG illustrations shared by text slides
// (Optimasi Dua Tahap, Pertanyaan Penelitian). Decorative only: no data.

// Screen position of a 3D point: x runs right-down, y runs left-down, z runs up.
const C30 = Math.cos(Math.PI / 6);
const iso = (ox, oy, s = 1) => ([x, y, z]) => [ox + (x - y) * C30 * s, oy + ((x + y) * 0.5 - z) * s];
const poly = (pt, points, fill, extra = '') =>
  `<polygon points="${points.map((p) => pt(p).map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}"
    stroke="#5f5a50" stroke-width="1.2" stroke-linejoin="round" ${extra}/>`;

/** The three visible faces of a box: top, right (x = x+w) and left (y = y+d). */
function box(pt, [x, y, z], [w, d, h], [top, right, left], extra = '') {
  const t = z + h;
  return poly(pt, [[x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]], top, extra)
    + poly(pt, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]], right, extra)
    + poly(pt, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]], left, extra);
}

export const SHADES = {
  blue: ['#8fa9c2', '#6d8aa6', '#5d7a96'],
  tan: ['#d6ae84', '#b98d60', '#a77d52'],
  sage: ['#a9bca6', '#8ea38b', '#7f957c'],
  kraft: ['#dccaa6', '#b9a581', '#c9b690'],
};

const frame = (body, viewBox = '0 0 300 190') =>
  `<svg viewBox="${viewBox}" class="art-svg" aria-hidden="true">${body}</svg>`;

/** Three loose product cubes (an order before packing). */
export function productCubes() {
  const pt = iso(109, 93, 0.95); // fits x 0–94, y 0–92, z 0–88 inside 220×190
  return frame(`${box(pt, [0, 0, 44], [44, 44, 44], SHADES.blue)}
    ${box(pt, [50, 0, 40], [44, 44, 44], SHADES.tan)}
    ${box(pt, [24, 48, 0], [44, 44, 44], SHADES.sage)}`, '0 0 220 190');
}

/** An open carton with three products standing in it. */
export function openCarton() {
  const pt = iso(134, 62, 0.85); // fits x 0–150, y 0–105, z 0–76 inside 300×190
  const [w, d, h] = [150, 105, 62];
  return frame(`${poly(pt, [[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]], '#9d8a68')}
    ${box(pt, [12, 12, 20], [44, 44, 44], SHADES.blue)}
    ${box(pt, [92, 8, 18], [44, 44, 58], SHADES.sage, 'fill-opacity="0.92"')}
    ${box(pt, [58, 52, 8], [44, 44, 44], SHADES.tan)}
    ${poly(pt, [[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]], SHADES.kraft[1])}
    ${poly(pt, [[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]], SHADES.kraft[2])}`);
}

/** Two closed cartons: the fixed packing profile. */
export function closedCartons() {
  const pt = iso(90, 72, 0.95); // two cartons side by side, inside 220×190
  const carton = (x, y) => box(pt, [x, y, 0], [64, 54, 50], SHADES.kraft)
    + `<line x1="${pt([x + 32, y, 50])[0]}" y1="${pt([x + 32, y, 50])[1]}"
        x2="${pt([x + 32, y + 54, 50])[0]}" y2="${pt([x + 32, y + 54, 50])[1]}" stroke="#9a8664" stroke-width="1.2"/>`;
  return frame(carton(0, 30) + carton(70, 0), '0 0 220 190');
}

/** A box truck with its cargo visible through the side (isometric). */
export function boxTruck() {
  const s = 0.75;
  const pt = iso(94, 72, s); // fits x 0–240, y 0–66, z 0–88 inside 300×190
  const side = (x0, x1, color) => poly(pt, [[x0, 66, 18], [x1, 66, 18], [x1, 66, 64], [x0, 66, 64]], color);
  const wheel = (x) => {
    const [cx, cy] = pt([x, 66, 0]);
    return `<ellipse cx="${cx}" cy="${cy}" rx="${13 * s}" ry="${15 * s}" fill="#4a4741"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${5 * s}" ry="${6 * s}" fill="#8d887d"/>`;
  };
  return frame(`${box(pt, [0, 0, 6], [180, 66, 82], ['#ebe7dd', '#bdb7aa', '#d8d3c7'])}
    ${poly(pt, [[10, 66, 12], [170, 66, 12], [170, 66, 70], [10, 66, 70]], '#f4f1ea')}
    ${side(18, 62, SHADES.blue[1])}${side(68, 112, SHADES.tan[1])}${side(118, 162, SHADES.sage[1])}
    ${box(pt, [184, 4, 6], [56, 62, 54], ['#a6b6c4', '#7f95a8', '#8ea2b4'])}
    ${poly(pt, [[240, 14, 34], [240, 54, 34], [240, 54, 54], [240, 14, 54]], '#dfe7ee')}
    ${wheel(36)}${wheel(146)}${wheel(214)}`);
}

/** Flat side view of a loaded truck next to a small route graph (loading + routing). */
export function truckAndRoute() {
  const cartons = [0, 1, 2].map((i) =>
    `<rect x="${24 + i * 46}" y="72" width="40" height="40" fill="${SHADES.kraft[0]}" stroke="#9a8664"/>`).join('');
  const stops = [[268, 46], [318, 66], [312, 126], [244, 104]];
  const route = stops.map((p, i) => { const q = stops[(i + 1) % stops.length]; return `M${p[0]},${p[1]} L${q[0]},${q[1]}`; }).join(' ');
  return frame(`<rect x="12" y="52" width="160" height="70" fill="#ebe7dd" stroke="#5f5a50" stroke-width="1.3"/>
    ${cartons}
    <path d="M176,70 h34 l20,24 v28 h-54 z" fill="#8ea2b4" stroke="#5f5a50" stroke-width="1.3"/>
    <path d="M182,76 h22 l13,16 h-35 z" fill="#eef2f5" stroke="#5f5a50"/>
    <circle cx="44" cy="126" r="11" fill="#4a4741"/><circle cx="198" cy="126" r="11" fill="#4a4741"/>
    <path d="${route}" fill="none" stroke="#6f8a74" stroke-width="2" stroke-dasharray="5 5"/>
    ${stops.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#6f8a74"/>`).join('')}`, '0 0 340 170');
}

/**
 * Wireframe carton with the plane an FFD rule fills first, in the same axes as the
 * 3D simulations (x right, y back, z up; origin front-left-bottom):
 * wall (z, x, y) → floor z = 0, layer (y, x, z) → front slice y = 0, column (x, y, z) → left slice x = 0.
 */
export function fillRuleArt(kind) {
  const [L, W, H] = [104, 70, 60];
  const pt = ([x, y, z]) => [24 + x + y * 0.55, 96 - z - y * 0.32];
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${pt(p).map((v) => v.toFixed(1)).join(',')}`).join(' ');
  const corners = [[0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0]];
  const top = corners.map(([x, y]) => [x, y, H]);
  const edges = [...corners.map((c, i) => [c, corners[(i + 1) % 4]]), ...top.map((c, i) => [c, top[(i + 1) % 4]]),
    ...corners.map((c, i) => [c, top[i]])];
  const plane = {
    wall: [[0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0]],
    layer: [[0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H]],
    column: [[0, 0, 0], [0, W, 0], [0, W, H], [0, 0, H]],
  }[kind];
  const axis = (to, color, label) => {
    const [x, y] = pt(to);
    return `<path d="${path([[0, 0, 0], to])}" stroke="${color}" stroke-width="1.8"/>
      <text x="${x + 4}" y="${y + 4}" font-size="12" font-family="var(--mono)" fill="${color}">${label}</text>`;
  };
  return frame(`<path d="${edges.map((e) => path(e)).join(' ')}" fill="none" stroke="#8d887d" stroke-width="1" stroke-dasharray="3 3"/>
    <path d="${path(plane)} Z" fill="#c9a77f" fill-opacity="0.75" stroke="#a7784a" stroke-width="1.2"/>
    ${axis([L + 16, 0, 0], '#b8461b', 'x')}${axis([0, W + 14, 0], '#5f8a6a', 'y')}${axis([0, 0, H + 18], '#4e79a7', 'z')}`,
  '0 0 190 112');
}
