// Extreme Point (EP) geometry shared by product packing and vehicle loading.
// Port of ep_alns/geometry/{extreme_points,feasibility,placement}.py.
// Coordinates are integer mm: x = length, y = width, z = height.

import { compareTuples, product, sortedBy } from './numeric.js';

export const ORIGIN = Object.freeze([0, 0, 0]);
export const pointKey = (p) => p.join(',');

/** Point-priority rules q (thesis Table 3.9): ascending lexicographic keys. */
export const CONSTRUCTION_KEYS = {
  wall: ([x, y, z]) => [z, x, y],
  layer: ([x, y, z]) => [y, x, z],
  column: ([x, y, z]) => [x, y, z],
};

export const CONSTRAINTS = ['orientation', 'boundary', 'non_overlap', 'full_support', 'fragility'];

/** Allowed orientations (Eq. 3.10): original, then a horizontal 90° turn. */
export function orientations([l, w, h]) {
  return l === w ? [[l, w, h]] : [[l, w, h], [w, l, h]];
}

export function makePlacement(item, point, size) {
  return { item, point, size, end: point.map((v, d) => v + size[d]) };
}

export const sortPoints = (points, construction) => sortedBy(points, CONSTRUCTION_KEYS[construction]);

// ---------------------------------------------------------------- feasibility

/** Volume of the occupied, origin-anchored envelope (BF score). */
export function envelopeVolume(placements) {
  if (!placements.length) return 0;
  return product([0, 1, 2].map((d) => Math.max(...placements.map((p) => p.end[d]))));
}

export function overlaps(a, b) {
  return [0, 1, 2].every((d) => Math.max(a.point[d], b.point[d]) < Math.min(a.end[d], b.end[d]));
}

/** Contact rectangle if b directly supports a (Eq. 3.14), else null. */
export function supportContact(a, b) {
  if (b.end[2] !== a.point[2]) return null;
  const x = Math.max(a.point[0], b.point[0]);
  const y = Math.max(a.point[1], b.point[1]);
  const X = Math.min(a.end[0], b.end[0]);
  const Y = Math.min(a.end[1], b.end[1]);
  return x < X && y < Y ? [x, y, X, Y] : null;
}

/** Exact union area of rectangles by coordinate compression (no double counting). */
export function unionArea(rectangles) {
  const xs = [...new Set(rectangles.flatMap((r) => [r[0], r[2]]))].sort((a, b) => a - b);
  const ys = [...new Set(rectangles.flatMap((r) => [r[1], r[3]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < ys.length; j++) {
      const covered = rectangles.some(([a, b, c, d]) => a <= xs[i] && xs[i + 1] <= c && b <= ys[j] && ys[j + 1] <= d);
      if (covered) area += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
    }
  }
  return area;
}

/** All placement constraints of Eq. 3.24–3.26; support must be exactly 100%. */
export function checkFeasibility(candidate, placed, limits) {
  const base = candidate.size[0] * candidate.size[1];
  const supporters = [];
  for (const other of placed) {
    const contact = supportContact(candidate, other);
    if (contact) supporters.push({ other, contact });
  }
  const area = candidate.point[2] === 0 ? base : unionArea(supporters.map((s) => s.contact));
  const checks = {
    orientation: orientations(candidate.item.size).some((s) => compareTuples(s, candidate.size) === 0),
    boundary: [0, 1, 2].every((d) => candidate.point[d] >= 0 && candidate.end[d] <= limits[d]),
    non_overlap: !placed.some((other) => overlaps(candidate, other)),
    full_support: area === base,
    fragility: !supporters.some((s) => s.other.item.fragile),
  };
  return { checks, support: area / base };
}

// ------------------------------------------------------------- extreme points

/** Project a point along the negative `axis` to the nearest blocking face or 0. */
export function projectToObstacle(point, axis, obstacles) {
  let face = 0;
  for (const o of obstacles) {
    if (o.end[axis] > point[axis]) continue;
    const blocks = [0, 1, 2].every((d) => d === axis || (o.point[d] <= point[d] && point[d] < o.end[d]));
    if (blocks) face = Math.max(face, o.end[axis]);
  }
  const result = [...point];
  result[axis] = face;
  return result;
}

/**
 * Figure 3.2: after placing `added`, its three positive faces each give two
 * projected points. Consumed, duplicate, outside and occupied points are removed.
 * Returns { points, generated } where generated lists every projection for display.
 */
export function updateExtremePoints(points, added, old, limits) {
  const result = new Map(points.map((p) => [pointKey(p), p]));
  result.delete(pointKey(added.point));
  const generated = [];
  for (let faceAxis = 0; faceAxis < 3; faceAxis++) {
    const face = [...added.point];
    face[faceAxis] = added.end[faceAxis];
    for (let axis = 0; axis < 3; axis++) {
      if (axis === faceAxis) continue;
      const projected = projectToObstacle(face, axis, old);
      generated.push({ from: face, axis, faceAxis, point: projected });
      result.set(pointKey(projected), projected);
    }
  }
  const all = [...old, added];
  const kept = [...result.values()].filter((p) =>
    p.every((v, d) => v >= 0 && v < limits[d]) &&
    !all.some((o) => p.every((v, d) => o.point[d] <= v && v < o.end[d])));
  return { points: kept, generated };
}

// ------------------------------------------------------------------ placement

/**
 * One FF/BF scan over EPs sorted by the q rule, without changing any state.
 * FF stops at the first feasible (point, orientation). BF evaluates all pairs and
 * takes the smallest post-placement envelope, ties by evaluation order.
 */
export function selectPlacement(item, points, placed, limits, config) {
  const candidates = sortPoints(points, config.construction);
  const rows = [];
  const options = [];
  for (const point of candidates) {
    for (const size of orientations(item.size)) {
      const row = { point, size, checks: null, support: null, score: null, status: 'not evaluated' };
      rows.push(row);
      if (options.length && config.insertion === 'first') continue;
      const candidate = makePlacement(item, point, size);
      const { checks, support } = checkFeasibility(candidate, placed, limits);
      const feasible = Object.values(checks).every(Boolean);
      row.checks = checks;
      row.support = support;
      row.status = feasible ? 'feasible' : 'rejected';
      if (feasible && config.insertion === 'best') row.score = envelopeVolume([...placed, candidate]);
      if (feasible) options.push({ candidate, score: row.score, index: rows.length - 1 });
    }
  }
  let chosen = null;
  if (options.length) {
    const pick = config.insertion === 'best'
      ? options.reduce((a, b) => (compareTuples([b.score, b.index], [a.score, a.index]) < 0 ? b : a))
      : options[0];
    chosen = pick.candidate;
    rows[pick.index].status = 'selected';
  }
  return { candidates, rows, chosen };
}
