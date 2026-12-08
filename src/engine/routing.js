// Fleet, directed routes, cost F(X) and post-repair EP evaluation.
// Port of ep_alns/domain/routes.py, input/vehicle_costs.py and routing/alns/problem.py.

import { loadVehicle, classifyLoadFailure } from './loading.js';
import { decimalProduct, fsum, isClose, product, sortedBy } from './numeric.js';

const REL_TOL = 1e-12;
const ABS_TOL_KM = 1e-9;

/** T_k = Q_k·e_k (range) and c_k1 = Q_k·p_k + h_k (full-tank fixed cost), Eq. 3.1. */
export function makeVehicle(row) {
  const fuelCost = decimalProduct(row.fuel_tank_capacity_l, row.fuel_price_idr_per_l);
  return {
    id: row.id,
    type: row.type,
    size: [row.L, row.W, row.H],
    volume: row.L * row.W * row.H,
    maxGrams: Math.round(row.payload_kg * 1000),
    reefer: row.reefer,
    costPerKm: row.cost_per_km,
    fuelCost,
    handlingCost: row.base_handling_cost_idr,
    fixedCost: fuelCost + row.base_handling_cost_idr,
    maxRouteKm: decimalProduct(row.fuel_tank_capacity_l, row.fuel_efficiency_km_per_l),
  };
}

export const withinRouteLimit = (km, limit) =>
  Number.isFinite(km) && (km <= limit || isClose(km, limit, REL_TOL, ABS_TOL_KM));

/**
 * The fixed-profile routing problem used by X0 construction and ALNS.
 * Ties resolve by ascending vehicle and customer ID.
 */
export class RoutingProblem {
  constructor(instance, cardboards, config) {
    this.config = config;
    this.fleet = sortedBy(instance.vehicles.map(makeVehicle), (v) => [v.id]);
    this.vehicles = new Map(this.fleet.map((v) => [v.id, v]));
    this.vehicleIndex = new Map(this.fleet.map((v, n) => [v.id, n]));
    this.globalLimit = instance.route_limit_km;
    this.distances = new Map(instance.distances.map((d) => [`${d.origin}>${d.destination}`, d.km]));
    this.cardboards = cardboards;
    this.customers = [...new Set(cardboards.map((c) => c.customer))].sort();
    this.customerIndex = new Map(this.customers.map((c, n) => [c, n]));
    this.groups = new Map(this.customers.map((c) => [c, cardboards.filter((b) => b.customer === c)]));
    this.mass = new Map(this.customers.map((c) => [c, this.groups.get(c).reduce((s, b) => s + b.grams, 0)]));
    this.cold = new Map(this.customers.map((c) => [c, this.groups.get(c).some((b) => b.cold)]));
  }

  arc(i, j) {
    return this.distances.get(`${i}>${j}`);
  }

  /** Directed closed-route distance D(R), including the return to the depot. */
  distance(visits) {
    if (!visits.length) return 0;
    const route = ['0', ...visits, '0'];
    return fsum(route.slice(1).map((c, n) => this.arc(route[n], c)));
  }

  /** c_k1 + c_k2·D(R_k); an empty route costs zero. */
  routeCost(vehicleId, visits) {
    if (!visits.length) return 0;
    const v = this.vehicles.get(vehicleId);
    return v.fixedCost + v.costPerKm * this.distance(visits);
  }

  routeLimit(vehicle) {
    return this.globalLimit == null ? vehicle.maxRouteKm : Math.min(vehicle.maxRouteKm, this.globalLimit);
  }

  /** Cheap screening without EP: distance limit T_k, payload, reefer. */
  screenReasons(vehicleId, visits) {
    const v = this.vehicles.get(vehicleId);
    const reasons = [];
    if (!withinRouteLimit(this.distance(visits), this.routeLimit(v))) reasons.push('route distance limit');
    if (visits.reduce((s, c) => s + this.mass.get(c), 0) > v.maxGrams) reasons.push('payload');
    if (!v.reefer && visits.some((c) => this.cold.get(c))) reasons.push('reefer compatibility');
    return reasons;
  }

  screen(vehicleId, visits) {
    return this.screenReasons(vehicleId, visits).length === 0;
  }

  /** Every vehicle × position that passes screening, cheapest first (no EP call). */
  insertionOptions(customer, routes) {
    const options = [];
    for (const v of this.fleet) {
      const old = routes[v.id] || [];
      const oldCost = this.routeCost(v.id, old);
      for (let position = 0; position <= old.length; position++) {
        const visits = [...old.slice(0, position), customer, ...old.slice(position)];
        if (!this.screen(v.id, visits)) continue;
        const cost = this.routeCost(v.id, visits);
        if (Number.isFinite(cost)) {
          options.push({ customer, vehicle: v.id, position, visits, delta: cost - oldCost });
        }
      }
    }
    return sortedBy(options, (o) => this.insertionKey(o));
  }

  insertionKey(o) {
    return [o.delta, this.customerIndex.get(o.customer), this.vehicleIndex.get(o.vehicle), o.position];
  }

  cardboardsOnRoute(visits) {
    const set = new Set(visits);
    return this.cardboards.filter((c) => set.has(c.customer));
  }

  load(vehicleId, visits, options) {
    return loadVehicle(this.cardboardsOnRoute(visits), this.vehicles.get(vehicleId), ['0', ...visits, '0'],
      this.config, options);
  }

  totalCost(routes) {
    return fsum(Object.entries(routes).map(([v, visits]) => this.routeCost(v, visits)));
  }

  totalDistance(routes) {
    return fsum(Object.values(routes).map((visits) => this.distance(visits)));
  }

  routesFromLoads(loads) {
    return Object.fromEntries(loads.map((l) => [l.vehicle.id, l.route.slice(1, -1)]));
  }

  /**
   * Check completeness and routes, then run EP only on changed complete routes.
   * stage: 'route_check_failed' | 'ep_failed' | 'feasible'; cost is null if infeasible.
   */
  evaluate(routes, previousLoads) {
    const active = Object.fromEntries(Object.entries(routes).filter(([, v]) => v.length));
    const errors = [];
    const served = Object.values(active).flat().sort();
    if (served.join() !== this.customers.join()) errors.push('Candidate does not serve every customer exactly once');
    for (const [vehicleId, visits] of Object.entries(active)) {
      if (!this.vehicles.has(vehicleId)) errors.push('Candidate uses a vehicle outside the inventory');
      else if (!this.screen(vehicleId, visits)) errors.push(`${vehicleId}: distance, payload or reefer screening failed`);
    }
    if (errors.length) return { loads: [], cost: null, errors, changed: [], stage: 'route_check_failed', failures: [] };

    const previous = new Map(previousLoads.map((l) => [l.vehicle.id, l]));
    const loads = [];
    const changed = [];
    const failures = [];
    for (const v of this.fleet) {
      const visits = active[v.id];
      if (!visits) continue;
      const old = previous.get(v.id);
      let load = old;
      if (!old || old.route.join() !== ['0', ...visits, '0'].join()) {
        load = this.load(v.id, visits);
        changed.push(v.id);
        if (load.errors.length) failures.push({ vehicle: v.id, cause: classifyLoadFailure(load) });
      }
      loads.push(load);
      errors.push(...load.errors.map((e) => `${v.id}: ${e}`));
    }
    const cost = this.totalCost(active);
    return { loads, cost: errors.length ? null : cost, errors, changed,
      stage: errors.length ? 'ep_failed' : 'feasible', failures };
  }
}

/** PRM: exterior cardboard volume over the volume of dispatched vehicles. */
export function loadingUtilization(cardboards, loads) {
  const capacity = loads.reduce((s, l) => s + l.vehicle.volume, 0);
  return capacity ? cardboards.reduce((s, c) => s + product(c.kind.outer), 0) / capacity : null;
}
