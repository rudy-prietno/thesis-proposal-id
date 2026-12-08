// ALNS over vehicle assignment and visit order with a fixed cardboard profile
// (thesis §3.3.4, Eq. 3.31–3.37, Tables 3.3–3.6).
// Port of ep_alns/routing/alns/{weights,destroy,repair,acceptance,search}.py.

import { PythonRandom } from './python-random.js';
import { RoutingProblem } from './routing.js';
import { fsum, minBy, sortedBy } from './numeric.js';

export const DESTROY = ['Random Removal', 'Cost-based Worst Removal', 'Related Removal'];
export const REPAIR = ['Greedy Insertion', 'Regret-3 Insertion', 'Random-order Cheapest Insertion'];
// Removal rate ρ_t ~ U[0.01, 0.10], drawn every iteration (author's decision 7 Dec 2026, replacing the fixed 0.3).
export const REMOVAL_RATE_RANGE = [0.01, 0.10];
export const BETA = 0.8;
export const COST_TOLERANCE = 1e-6;

// ------------------------------------------------------- weights (Eq. 3.32, 3.36)

/** Roulette wheel over half-open cumulative intervals [b_{i-1}, b_i). */
export function roulette(weights, rng) {
  const total = fsum(weights);
  const probabilities = weights.map((w) => w / total);
  const draw = rng.random();
  for (let i = 0; i < weights.length; i++) {
    const boundary = fsum(weights.slice(0, i + 1)) / total;
    if (draw < boundary || i === weights.length - 1) return { index: i, probabilities, draw };
  }
  throw new Error('unreachable');
}

/** w ← β·w + (1−β)·ψ for the selected operator only. */
export function adapt(weights, selected, score) {
  const updated = [...weights];
  updated[selected] = Math.max(1e-300, BETA * weights[selected] + (1 - BETA) * score);
  return updated;
}

// ---------------------------------------------------------- destroy (Table 3.4)

/** Eq. 3.33 with ρ_t: q_t = min{|C|, max{1, ⌊ρ_t|C| + ½⌋}} (rate 0.3 keeps the old integer arithmetic). */
export const removalCount = (n, rate) => (rate === 0.3
  ? Math.min(n, Math.max(1, Math.floor((3 * n + 5) / 10)))
  : Math.min(n, Math.max(1, Math.floor(rate * n + 0.5))));

/** ρ_t from the run's single RNG, one draw per iteration after both roulette draws (Python rng.uniform). */
export const drawRemovalRate = (rng) => {
  const [a, b] = REMOVAL_RATE_RANGE;
  return a + (b - a) * rng.random();
};

function removeCustomer(routes, customer) {
  for (const [vehicle, visits] of Object.entries(routes)) {
    if (!visits.includes(customer)) continue;
    const remaining = visits.filter((c) => c !== customer);
    if (remaining.length) routes[vehicle] = remaining;
    else delete routes[vehicle];
    return;
  }
}

const DESTROY_OPERATORS = [
  // Random Removal: uniform sample of q customers.
  (problem, partial, available, q, rng) => rng.sample(available, q),
  // Cost-based Worst Removal: largest saving, recomputed after every removal.
  (problem, partial, available, q) => {
    const removed = [];
    for (let k = 0; k < q; k++) {
      const choices = [];
      for (const [vehicle, visits] of Object.entries(partial)) {
        const before = problem.routeCost(vehicle, visits);
        for (const c of visits) {
          const saving = before - problem.routeCost(vehicle, visits.filter((x) => x !== c));
          choices.push([-saving, problem.customerIndex.get(c), c]);
        }
      }
      const customer = minBy(choices, (x) => x)[2];
      removed.push(customer);
      removeCustomer(partial, customer);
    }
    return removed;
  },
  // Related Removal: one random anchor plus its q−1 nearest, κ = (d_ij + d_ji)/2.
  (problem, partial, available, q, rng) => {
    const anchor = rng.choice(available);
    const related = sortedBy(available.filter((c) => c !== anchor),
      (c) => [(problem.arc(anchor, c) + problem.arc(c, anchor)) / 2, problem.customerIndex.get(c)]);
    return [anchor, ...related.slice(0, q - 1)];
  },
];

export function destroy(problem, routes, operator, q, rng) {
  const partial = Object.fromEntries(Object.entries(routes).filter(([, v]) => v.length).map(([k, v]) => [k, [...v]]));
  const available = sortedBy(Object.values(partial).flat(), (c) => [problem.customerIndex.get(c)]);
  const removed = DESTROY_OPERATORS[operator](problem, partial, available, q, rng);
  if (operator !== 1) removed.forEach((c) => removeCustomer(partial, c));
  return { partial, removed };
}

// ----------------------------------------------------------- repair (Table 3.5)

/** Regret-3 over the best position of DISTINCT vehicles; scarce alternatives first. */
function regretChoice(problem, customer, options) {
  const perVehicle = new Map();
  for (const o of options) if (!perVehicle.has(o.vehicle)) perVehicle.set(o.vehicle, o);
  const alternatives = sortedBy([...perVehicle.values()], (o) => problem.insertionKey(o));
  const best = alternatives[0];
  const count = alternatives.length;
  const ids = [problem.customerIndex.get(customer), problem.vehicleIndex.get(best.vehicle), best.position];
  if (count < 3) return { priority: [0, count, best.delta, ...ids], best, count, regret: null };
  const regret = alternatives.slice(1, 3).reduce((s, o) => s + (o.delta - best.delta), 0);
  return { priority: [1, -regret, ...ids], best, count, regret };
}

function cheapestChoice(problem, customer, options) {
  return { priority: problem.insertionKey(options[0]), best: options[0], count: null, regret: null };
}

const REPAIR_RULES = [
  { choose: cheapestChoice, randomOrder: false }, // Greedy
  { choose: regretChoice, randomOrder: false }, // Regret-3
  { choose: cheapestChoice, randomOrder: true }, // Random-order Cheapest
];

/** Reinsert with screening only (distance, payload, reefer); EP waits until repair is complete. */
export function repair(problem, routes, removed, operator, rng) {
  const { choose, randomOrder } = REPAIR_RULES[operator];
  const partial = Object.fromEntries(Object.entries(routes).map(([k, v]) => [k, [...v]]));
  const pending = sortedBy(removed, (c) => [problem.customerIndex.get(c)]);
  const insertions = [];
  if (randomOrder) rng.shuffle(pending);
  while (pending.length) {
    const choices = [];
    for (const customer of randomOrder ? pending.slice(0, 1) : pending) {
      const options = problem.insertionOptions(customer, partial);
      if (!options.length) return { routes: partial, ok: false, insertions, failure: `No screened insertion for ${customer}` };
      choices.push(choose(problem, customer, options));
    }
    const { best, count, regret } = minBy(choices, (c) => c.priority);
    partial[best.vehicle] = best.visits;
    pending.splice(pending.indexOf(best.customer), 1);
    insertions.push({ customer: best.customer, vehicle: best.vehicle, position: best.position,
      delta: best.delta, alternatives: count, regret });
  }
  return { routes: partial, ok: true, insertions, failure: null };
}

// ------------------------------------------------- acceptance (Eq. 3.31, 3.34–3.35)

/** τ0 = −0.05·F(X0)/ln 0.5 and α = 0.01^{1/(H−1)}. */
export const temperatures = (initialCost, H) => [-0.05 * initialCost / Math.log(0.5), 0.01 ** (1 / (H - 1))];

const lower = (cost, reference) => cost < reference - COST_TOLERANCE;

/** SA acceptance and score ψ ∈ {5, 3, 1, 0} (Table 3.6). */
export function accept(candidate, current, best, temperature, rng) {
  if (candidate === null) return { accepted: false, probability: 0, draw: null, score: 0, delta: null };
  const delta = candidate - current;
  const worse = delta > COST_TOLERANCE;
  const probability = worse ? Math.exp(-delta / temperature) : 1;
  const draw = worse ? rng.random() : null;
  const accepted = !worse || draw < probability;
  const score = !accepted ? 0 : lower(candidate, best) ? 5 : lower(candidate, current) ? 3 : 1;
  return { accepted, probability, draw, score, delta };
}

// ------------------------------------------------------------- search (Eq. 3.37)

/**
 * One ALNS run from a feasible X0. Every iteration is recorded so the slides
 * can replay operator choice, destroy/repair, EP checks, acceptance and weights.
 */
export function optimize(instance, packing, initial, { iterations = 1000, stagnation = 200, seed = 0, onProgress } = {}) {
  const problem = new RoutingProblem(instance, packing.cardboards, packing.config);
  const rng = new PythonRandom(seed);
  let temperature;
  let alpha;
  [temperature, alpha] = temperatures(initial.cost, iterations);
  const temperature0 = temperature;
  let current = initial.loads;
  let best = initial.loads;
  let currentCost = initial.cost;
  let bestCost = initial.cost;
  let destroyWeights = DESTROY.map(() => 1);
  let repairWeights = REPAIR.map(() => 1);
  let stagnant = 0;
  const history = [];
  const snapshots = [{ iteration: -1, cost: bestCost, routes: problem.routesFromLoads(best) }];

  for (let t = 0; t < iterations; t++) {
    const d = roulette(destroyWeights, rng);
    const r = roulette(repairWeights, rng);
    const before = problem.routesFromLoads(current);
    const removalRate = drawRemovalRate(rng);
    const q = removalCount(problem.customers.length, removalRate);
    const { partial, removed } = destroy(problem, before, d.index, q, rng);
    const repaired = repair(problem, partial, removed, r.index, rng);
    const evaluated = repaired.ok
      ? problem.evaluate(repaired.routes, current)
      : { loads: [], cost: null, errors: [repaired.failure], changed: [], stage: 'repair_failed', failures: [] };
    const decision = accept(evaluated.cost, currentCost, bestCost, temperature, rng);
    const row = {
      iteration: t, destroy: d.index, repair: r.index,
      destroyDraw: d.draw, repairDraw: r.draw,
      destroyProbabilities: d.probabilities, repairProbabilities: r.probabilities,
      destroyWeightsBefore: destroyWeights, repairWeightsBefore: repairWeights,
      removed, removalRate, q, insertions: repaired.insertions,
      routesBefore: before, partialRoutes: partial, candidateRoutes: repaired.routes,
      stage: evaluated.stage, errors: evaluated.errors, changed: evaluated.changed, failures: evaluated.failures,
      candidateLoads: evaluated.loads.filter((l) => evaluated.changed.includes(l.vehicle.id)),
      candidateAllLoads: evaluated.loads, // display only: changed routes plus the unchanged loads kept from X_t
      candidateCost: evaluated.cost, currentCostBefore: currentCost, bestCostBefore: bestCost,
      temperature, ...decision,
    };
    if (decision.accepted) {
      current = evaluated.loads;
      currentCost = evaluated.cost;
    }
    if (decision.score === 5) {
      best = evaluated.loads;
      bestCost = evaluated.cost;
      stagnant = 0;
      snapshots.push({ iteration: t, cost: bestCost, routes: problem.routesFromLoads(best) });
    } else {
      stagnant++;
    }
    destroyWeights = adapt(destroyWeights, d.index, decision.score);
    repairWeights = adapt(repairWeights, r.index, decision.score);
    const stop = t + 1 >= iterations || stagnant >= stagnation;
    Object.assign(row, {
      currentCost, bestCost, stagnation: stagnant,
      destroyWeightsAfter: destroyWeights, repairWeightsAfter: repairWeights,
      nextTemperature: stop ? null : temperature * alpha,
      currentRoutes: problem.routesFromLoads(current), bestRoutes: problem.routesFromLoads(best),
    });
    history.push(row);
    if (onProgress && (t % 5 === 4 || stop)) onProgress(t + 1, iterations);
    if (stop) break;
    temperature *= alpha;
  }
  const feasible = history.filter((h) => h.candidateCost !== null).length;
  return {
    initialCost: initial.cost, totalCost: bestCost, loads: best, history, snapshots,
    temperature0, alpha, removalRateRange: REMOVAL_RATE_RANGE, destroyWeights, repairWeights,
    improvementPercent: 100 * (initial.cost - bestCost) / initial.cost,
    feasibleCandidates: feasible,
    stopReason: [history.length >= iterations && 'iteration budget H', stagnant >= stagnation && 'stagnation L']
      .filter(Boolean).join(' + '),
  };
}
