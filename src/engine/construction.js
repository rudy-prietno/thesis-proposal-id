// EP-assisted construction of the initial solution X0 (thesis Eq. 3.27–3.30).
// Port of ep_alns/routing/construction/ep_insertion.py.
// Two construction strategies (decision 7 Dec 2026): the first ('A') uses the whole fleet; the second ('V') considers
// the vehicles of the smallest cargo volume only when no larger vehicle has a feasible insertion (direct insertion and
// recovery). X0 is the complete plan with the lower total cost at the recorded precision; ties keep the first.

import { RoutingProblem, loadingUtilization } from './routing.js';
import { compareTuples, minBy, product, sortedBy } from './numeric.js';

/**
 * Fixed priority key: fewest eligible vehicles |A_c| (weight, reefer and each
 * cardboard fitting alone), larger exterior volume V_c, shorter round trip, ID.
 */
export function customerPriority(problem, customer) {
  const boxes = problem.groups.get(customer);
  const eligible = problem.fleet.filter((v) => {
    if (problem.mass.get(customer) > v.maxGrams || (problem.cold.get(customer) && !v.reefer)) return false;
    return boxes.every((b) => {
      const [l, w, h] = b.kind.outer;
      return [[l, w, h], [w, l, h]].some((s) => s.every((d, i) => d <= v.size[i]));
    });
  });
  const volume = boxes.reduce((s, b) => s + product(b.kind.outer), 0);
  return { key: [eligible.length, -volume, problem.distance([customer]), customer], eligible: eligible.map((v) => v.id), volume };
}

export const X0_STARTS = ['A', 'V'];
const COST_TOLERANCE_IDR = 1e-6;
const ABS_TOL_KM = 1e-9;

/** Python round(): half to even, so selection keys match ep-alns exactly. */
function pyRound(x) {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}
const costKey = (idr) => pyRound(idr / COST_TOLERANCE_IDR);
const distanceKey = (km) => pyRound(km / ABS_TOL_KM);

/** IDs of the vehicles with the smallest cargo volume, or an empty set for a uniform fleet. */
export function smallestCargoVehicles(fleet) {
  const volumes = new Map(fleet.map((v) => [v.id, product(v.size)]));
  const values = [...volumes.values()];
  if (new Set(values).size < 2) return new Set();
  const smallest = Math.min(...values);
  return new Set([...volumes].filter(([, v]) => v === smallest).map(([k]) => k));
}

class EPInsertionSearch {
  constructor(instance, packing, start = 'A') {
    this.problem = new RoutingProblem(instance, packing.cardboards, packing.config);
    this.fleet = sortedBy(this.problem.fleet, (v) => [v.id]);
    this.start = start;
    this.small = start === 'V' ? smallestCargoVehicles(this.fleet) : new Set();
    this.attempts = [];
    this.cache = new Map();
    this.epCalls = 0;
  }

  load(vehicleId, visits) {
    const key = `${vehicleId}|${visits.join(',')}`;
    if (!this.cache.has(key)) {
      this.epCalls++;
      this.cache.set(key, this.problem.load(vehicleId, visits));
    }
    return this.cache.get(key);
  }

  /** Screen the closed route, then run EP on a separate load (Eq. 3.27–3.28). */
  probe(customer, vehicle, visits, plans, phase, { position = null, displaced = null } = {}) {
    const p = this.problem;
    const oldVisits = plans[vehicle.id] ? plans[vehicle.id].route.slice(1, -1) : [];
    const cost = p.routeCost(vehicle.id, visits);
    const reasons = p.screenReasons(vehicle.id, visits);
    if (!Number.isFinite(cost)) reasons.push('nonfinite cost');
    let load = null;
    if (!reasons.length) {
      load = this.load(vehicle.id, visits);
      reasons.push(...load.errors);
    }
    const attempt = {
      customer, vehicle: vehicle.id, phase, position, displaced, route: ['0', ...visits, '0'],
      distance: p.distance(visits),
      deltaCost: cost - p.routeCost(vehicle.id, oldVisits),
      deltaDistance: p.distance(visits) - p.distance(oldVisits),
      status: reasons.length ? 'rejected' : 'feasible',
      reason: reasons.join('; '),
    };
    this.attempts.push(attempt);
    return reasons.length ? null : { load, attempt };
  }

  /** Every vehicle (by ID) and every insertion position, including unused units. */
  options(customer, plans, phase, displaced = null) {
    const result = [];
    for (const vehicle of this.fleet) {
      const visits = plans[vehicle.id] ? plans[vehicle.id].route.slice(1, -1) : [];
      for (let position = 0; position <= visits.length; position++) {
        const candidate = [...visits.slice(0, position), customer, ...visits.slice(position)];
        const option = this.probe(customer, vehicle, candidate, plans, phase, { position, displaced });
        if (option) result.push(option);
      }
    }
    if (this.small.size) { // second strategy: smallest-cargo vehicles only when no larger vehicle fits
      const larger = result.filter((o) => !this.small.has(o.attempt.vehicle));
      return larger.length ? larger : result;
    }
    return result;
  }

  static insertionKey(o) {
    const a = o.attempt;
    return [costKey(a.deltaCost), distanceKey(a.deltaDistance), a.vehicle, a.position];
  }

  static commit(plans, option) {
    return { ...plans, [option.load.vehicle.id]: option.load };
  }

  totals(plans) {
    const routes = Object.fromEntries(Object.entries(plans).map(([k, l]) => [k, l.route.slice(1, -1)]));
    return [this.problem.totalCost(routes), this.problem.totalDistance(routes)];
  }

  /**
   * Remove one served customer, insert the pending one, reinsert the removed one. The shortened source route is an
   * intermediate state; it is checked only when it is itself a final route (review finding S2-01).
   */
  recover(customer, plans) {
    const [beforeCost, beforeDistance] = this.totals(plans);
    const served = Object.values(plans).flatMap((l) => l.route.slice(1, -1)).sort();
    let best = null;
    let bestKey = null;
    let selected = [];
    for (const displaced of served) {
      const source = Object.values(plans).find((l) => l.route.slice(1, -1).includes(displaced));
      const visits = source.route.slice(1, -1).filter((c) => c !== displaced);
      const reduced = { ...plans };
      let shortened = null;
      if (visits.length) {
        shortened = { route: ['0', ...visits, '0'], vehicle: source.vehicle };
        reduced[source.vehicle.id] = shortened;
      } else {
        delete reduced[source.vehicle.id];
      }
      let sourceCheck = null; // probed lazily, once per displaced customer
      for (const first of this.options(customer, reduced, 'recovery-pending', displaced)) {
        const intermediate = EPInsertionSearch.commit(reduced, first);
        for (const second of this.options(displaced, intermediate, 'recovery-reinsert', displaced)) {
          let complete = EPInsertionSearch.commit(intermediate, second);
          let check = null;
          if (shortened && complete[source.vehicle.id] === shortened) {
            if (sourceCheck === null) {
              sourceCheck = this.probe(displaced, source.vehicle, visits, plans, 'recovery-source', { displaced }) || false;
            }
            if (sourceCheck === false) continue;
            check = sourceCheck;
            complete = EPInsertionSearch.commit(complete, check);
          }
          const [cost, distance] = this.totals(complete);
          const key = [costKey(cost - beforeCost), distanceKey(distance - beforeDistance)];
          if (bestKey === null || compareTuples(key, bestKey) < 0) {
            best = complete;
            bestKey = key;
            selected = [check, first, second].filter(Boolean).map((o) => o.attempt);
          }
        }
      }
    }
    if (best) for (const row of selected) row.status = 'selected';
    return best;
  }
}

/** One construction strategy (Eq. 3.27–3.30): fixed customer priority, cheapest EP-feasible insertion, recovery. */
function construct(instance, packing, start) {
  const search = new EPInsertionSearch(instance, packing, start);
  const order = sortedBy(search.problem.customers, (c) => customerPriority(search.problem, c).key);
  let plans = {};
  const steps = [];
  let recoveries = 0;
  const unserved = new Set(order);
  for (const customer of order) {
    const first = search.attempts.length;
    const options = search.options(customer, plans, 'direct');
    let recovered = false;
    if (options.length) {
      const chosen = minBy(options, EPInsertionSearch.insertionKey);
      chosen.attempt.status = 'selected';
      plans = EPInsertionSearch.commit(plans, chosen);
    } else {
      const result = search.recover(customer, plans);
      if (!result) break;
      plans = result;
      recovered = true;
      recoveries++;
    }
    unserved.delete(customer);
    steps.push({ customer, recovered, attempts: search.attempts.slice(first), routes: routesOf(plans) });
  }
  const [cost, distance] = search.totals(plans);
  return { start, search, order, plans, steps, unserved, recoveries, cost, distance };
}

/**
 * Build X0 deterministically with both strategies and keep the complete plan with the lower total cost at the
 * recorded precision (ties keep the first strategy). `steps` records, per customer, every probe and the committed plan
 * of the chosen strategy for playback; `starts` summarises both strategies.
 */
export function constructInitialSolution(instance, packing, starts = X0_STARTS) {
  const runs = [];
  const records = [];
  for (const start of starts) {
    if (start === 'V' && !smallestCargoVehicles(instance.vehicles.map((r) => ({ id: r.id, size: [r.L, r.W, r.H] }))).size) {
      records.push({ start, status: 'not_applicable', cost: null, distance: null, vehicles: null, recoveries: null });
      continue;
    }
    const run = construct(instance, packing, start);
    runs.push(run);
    records.push({ start, status: run.unserved.size ? 'failed' : 'complete', cost: run.cost, distance: run.distance,
      vehicles: Object.keys(run.plans).length, recoveries: run.recoveries });
  }
  const complete = runs.filter((r) => !r.unserved.size);
  const chosen = complete.length ? minBy(complete, (r) => [costKey(r.cost)]) : runs[0];
  const { search, order, plans, steps, unserved, recoveries, cost, distance } = chosen;
  const loads = Object.keys(plans).sort().map((k) => plans[k]);
  const errors = unserved.size ? [`Heuristic construction failure: unserved customers ${[...unserved].sort()}`] : [];
  return {
    start: chosen.start, starts: records,
    order, steps, loads, cost, distance, errors, recoveries,
    attempts: search.attempts.length, epCalls: runs.reduce((s, r) => s + r.search.epCalls, 0),
    PRM: errors.length ? null : loadingUtilization(packing.cardboards, loads),
  };
}

const routesOf = (plans) =>
  Object.fromEntries(Object.keys(plans).sort().map((k) => [k, plans[k].route.slice(1, -1)]));
