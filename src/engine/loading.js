// Stage 2 vehicle loading with EP and LIFO unloading (thesis §3.3.3, Fig. 3.4).
// Port of ep_alns/loading/{engine,lifo}.py.

import { ORIGIN, CONSTRAINTS, selectPlacement, updateExtremePoints, sortPoints } from './geometry.js';
import { makeItem } from './packing.js';
import { sortedBy } from './numeric.js';

/** A packed cardboard becomes one rigid box: exterior size, mass and flags. */
export const cardboardAsBox = (c) => makeItem(c.id, c.customer, c.kind.outer, c.grams, c.fragile, c.cold);

/**
 * Load the route's cardboards with the same q as packing (eta unused).
 * Customer groups enter in reverse visit order; inside a group: non-fragile,
 * larger exterior volume, then ID. LIFO is simulated after the full layout.
 * A failure means the heuristic found no layout, not that none exists.
 */
export function loadVehicle(cardboards, vehicle, route, config, { trace = false } = {}) {
  const errors = [];
  const visits = route.slice(1, -1);
  const customers = new Set(cardboards.map((c) => c.customer));
  const validRoute = cardboards.length > 0 && new Set(cardboards.map((c) => c.id)).size === cardboards.length &&
    route.length >= 3 && route[0] === '0' && route.at(-1) === '0' && !visits.includes('0') &&
    new Set(visits).size === visits.length && visits.length === customers.size && visits.every((c) => customers.has(c));
  if (!validRoute) errors.push('Require unique cardboards and a closed route covering their customers once');
  if (cardboards.reduce((s, c) => s + c.grams, 0) > vehicle.maxGrams) errors.push('Vehicle payload exceeded');
  if (cardboards.some((c) => c.cold) && !vehicle.reefer) errors.push('Cold cardboard boxes require a reefer vehicle');
  if (errors.length) return { vehicle, route, placements: [], unloading: [], steps: [], errors };

  const position = new Map(visits.map((c, n) => [c, n]));
  const boxes = sortedBy(cardboards.map(cardboardAsBox),
    (b) => [-position.get(b.customer), b.fragile, -b.volume, b.id]);
  let points = [ORIGIN];
  const placed = [];
  const steps = [];
  for (const box of boxes) {
    const { candidates, rows, chosen } = selectPlacement(box, points, placed, vehicle.size, config);
    const before = [...placed];
    let generated = [];
    if (chosen) {
      ({ points, generated } = updateExtremePoints(points, chosen, before, vehicle.size));
      placed.push(chosen);
    }
    const step = { box, chosen, rejected: summarizeRejections(rows) };
    if (trace) {
      Object.assign(step, { before, epBefore: candidates, epAfter: sortPoints(points, config.construction), generated, rows });
    }
    steps.push(step);
    if (!chosen) {
      errors.push(`Heuristic loading failure for cardboard ${box.id}`);
      break;
    }
  }
  let unloading = [];
  let edges = [];
  try {
    edges = precedenceEdges(placed, route);
    unloading = unloadingOrder(placed, edges);
  } catch (error) {
    errors.push(error.message);
  }
  return { vehicle, route, placements: placed, unloading, edges, steps, errors };
}

function summarizeRejections(rows) {
  const counts = Object.fromEntries(CONSTRAINTS.map((c) => [c, 0]));
  for (const row of rows) {
    if (row.status !== 'rejected') continue;
    for (const [name, ok] of Object.entries(row.checks)) if (!ok) counts[name]++;
  }
  return counts;
}

// ----------------------------------------------------------------------- LIFO

const overlapOn = (a, b, axes) => axes.every((d) => Math.max(a.point[d], b.point[d]) < Math.min(a.end[d], b.end[d]));

/**
 * Directed (first, second, reason) edges for unloading: earlier visit first,
 * door at +X (positive YZ overlap: the box nearer the door leaves first), and
 * upper before lower (positive XY overlap), including non-touching stacks.
 */
export function precedenceEdges(placements, route) {
  const visit = new Map(route.slice(1, -1).map((c, n) => [c, n]));
  const edges = new Map();
  const add = (first, second, reason) => edges.set(`${first}|${second}|${reason}`, [first, second, reason]);
  placements.forEach((a, n) => {
    for (const b of placements.slice(n + 1)) {
      const va = visit.get(a.item.customer);
      const vb = visit.get(b.item.customer);
      if (va !== vb) {
        const [first, second] = va < vb ? [a, b] : [b, a];
        add(first.item.id, second.item.id, 'customer visit');
      }
      if (overlapOn(a, b, [1, 2])) {
        if (a.end[0] <= b.point[0]) add(b.item.id, a.item.id, 'door +X');
        else if (b.end[0] <= a.point[0]) add(a.item.id, b.item.id, 'door +X');
      }
      if (overlapOn(a, b, [0, 1])) {
        if (a.end[2] <= b.point[2]) add(b.item.id, a.item.id, 'upper first');
        else if (b.end[2] <= a.point[2]) add(a.item.id, b.item.id, 'upper first');
      }
    }
  });
  return [...edges.values()].sort((x, y) => (x.join('|') < y.join('|') ? -1 : 1));
}

/** Topological sort with smallest-ID tie-break; a cycle means LIFO is violated. */
export function unloadingOrder(placements, edges) {
  const successors = new Map(placements.map((p) => [p.item.id, new Set()]));
  const degree = new Map(placements.map((p) => [p.item.id, 0]));
  for (const [first, second] of edges) {
    if (!successors.get(first).has(second)) {
      successors.get(first).add(second);
      degree.set(second, degree.get(second) + 1);
    }
  }
  const available = [...degree].filter(([, d]) => d === 0).map(([id]) => id);
  const order = [];
  while (available.length) {
    available.sort();
    const id = available.shift();
    order.push(id);
    for (const other of [...successors.get(id)].sort()) {
      degree.set(other, degree.get(other) - 1);
      if (degree.get(other) === 0) available.push(other);
    }
  }
  if (order.length !== placements.length) {
    throw new Error('LIFO precedence cycle: door, stack and visit order conflict');
  }
  return order;
}

/** First failure cause of one load, as recorded in the ALNS diagnostics. */
export function classifyLoadFailure(load) {
  if (!load.errors.length) return null;
  const failed = load.steps.find((s) => !s.chosen);
  if (failed) {
    const causes = Object.entries(failed.rejected || {}).filter(([, n]) => n > 0).map(([name]) => name);
    return causes.length === 1 ? causes[0] : 'ep_candidates_exhausted';
  }
  if (load.errors.some((e) => e.includes('LIFO'))) return 'lifo';
  if (load.errors.some((e) => e.includes('payload'))) return 'payload';
  if (load.errors.some((e) => e.includes('reefer'))) return 'reefer';
  return 'independent_check';
}
