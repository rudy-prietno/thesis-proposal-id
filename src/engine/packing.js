// Stage 1 — Product Packing with EP (thesis §3.3.3).
// Port of ep_alns/packing/{engine,service}.py and input/instance.parse_packing_inputs.

import { ORIGIN, envelopeVolume, selectPlacement, sortPoints, updateExtremePoints } from './geometry.js';
import { minBy, product, sortedBy } from './numeric.js';

/** Table 3.9: four placement settings q, five recursion thresholds eta. */
export const LOADING_SETTINGS = [['first', 'wall'], ['first', 'layer'], ['first', 'column'], ['best', 'wall']];
export const ETA_VALUES = [0.5, 0.6, 0.7, 0.8, 0.9];

export const makeConfig = (insertion = 'first', construction = 'wall', eta = 0.7) =>
  ({ insertion, construction, eta, key: `${insertion}-${construction}-${eta}` });

export function makeItem(id, customer, size, grams, fragile = false, cold = false) {
  return { id, customer, size, grams, fragile, cold, volume: product(size) };
}

export function makeCardboard(id, customer, kind, placements) {
  const volume = placements.reduce((s, p) => s + p.item.volume, 0);
  return {
    id, customer, kind, placements,
    grams: placements.reduce((s, p) => s + p.item.grams, 0),
    fragile: placements.some((p) => p.item.fragile),
    cold: placements.some((p) => p.item.cold),
    utilization: volume / kind.volume,
  };
}

/** Expand order quantities into unique physical units and read the catalog. */
export function parsePackingInputs(instance) {
  const products = new Map(instance.products.map((p) => [p.id, p]));
  const catalog = instance.cardboards.map((c) => ({
    id: c.id, inner: [c.L, c.W, c.H], outer: [c.outer_L, c.outer_W, c.outer_H], volume: c.L * c.W * c.H,
    reefer: Boolean(c.reefer),
  }));
  const units = [];
  instance.orders.forEach((row, index) => {
    const p = products.get(row.product);
    for (let j = 0; j < row.quantity; j++) {
      units.push(makeItem(`${row.customer}:${row.product}:${index + 1}:${j + 1}`, row.customer,
        [p.L, p.W, p.H], p.grams, p.fragile, p.cold));
    }
  });
  return { units, catalog };
}

/** Non-fragile first, then decreasing volume, product ID and unit ordinals. */
export function itemOrderKey(item) {
  const parts = item.id.split(':');
  const identity = parts.length === 4 && /^\d+$/.test(parts[2]) && /^\d+$/.test(parts[3])
    ? [parts[1], Number(parts[2]), Number(parts[3])]
    : [item.id, 0, 0];
  return [item.fragile, -item.volume, ...identity];
}

export function packingUtilization(cardboards) {
  const volume = cardboards.reduce((s, c) => s + c.kind.volume, 0);
  const used = cardboards.reduce((s, c) => s + c.placements.reduce((t, p) => t + p.item.volume, 0), 0);
  return volume ? used / volume : 0;
}

/** Evaluate one cardboard without changing its accepted placements or EPs. */
function tryPlacement(item, kind, placed, points, config) {
  const { candidates, rows, chosen } = selectPlacement(item, points, placed, kind.inner, config);
  let after = placed;
  let epAfter = points;
  let generated = [];
  if (chosen) {
    ({ points: epAfter, generated } = updateExtremePoints(points, chosen, placed, kind.inner));
    after = [...placed, chosen];
  }
  return { item, before: placed, after, epBefore: candidates, epAfter: sortPoints(epAfter, config.construction),
    generated, rows, chosen };
}

/**
 * FF scans open cardboards in opening order; BF compares free volume, then
 * envelope, then opening order. A new cardboard opens only when none fits,
 * using the first catalog type (largest inner volume first) that fits.
 * `log` receives every placement trial in chronological order (for playback).
 */
function packOpenCardboards(units, types, config, depth, ctx) {
  const opened = [];
  for (const item of sortedBy(units, itemOrderKey)) {
    const choices = [];
    for (const state of opened) {
      const step = tryPlacement(item, state.kind, state.placed, state.points, config);
      const entry = { attempt: state.id, kind: state.kind, depth, opening: false, ...step };
      ctx.log.push(entry);
      if (step.chosen) {
        const free = state.kind.volume - state.placed.reduce((s, p) => s + p.item.volume, 0) - item.volume;
        entry.free = free;
        entry.envelope = envelopeVolume(step.after);
        choices.push({ key: [free, entry.envelope, state.id], state, step, entry });
        if (config.insertion === 'first') break;
      }
    }
    let chosen = null;
    if (choices.length) {
      chosen = config.insertion === 'best' ? minBy(choices, (c) => c.key) : choices[0];
    } else {
      for (const kind of types) {
        const state = { id: ++ctx.attempts, kind, depth, placed: [], points: [ORIGIN] };
        const step = tryPlacement(item, kind, [], [ORIGIN], config);
        const entry = { attempt: state.id, kind, depth, opening: true, ...step };
        ctx.log.push(entry);
        if (step.chosen) {
          opened.push(state);
          chosen = { state, step, entry };
          break;
        }
      }
      if (!chosen) return null;
    }
    chosen.entry.committed = true; // playback marker only
    chosen.state.placed = chosen.step.after;
    chosen.state.points = chosen.step.epAfter;
  }
  return opened;
}

/**
 * Allowed catalog G_c = { g in G : R_c <= s_g } (Eq. 3.2, ep-alns allowed_cardboard_types). R_c = 1 when at least one
 * unit of the order needs refrigeration: every unit of that customer, ambient ones included, is packed in COLD types
 * only. R_c = 0: the whole catalog, in the given order. G_c bounds every recursive repack.
 */
export const allowedCartonTypes = (items, catalog) => {
  const cold = items.some((i) => i.cold);
  return catalog.filter((c) => c.reefer || !cold);
};

/**
 * Pack one customer's units, then repack low-utilisation cardboards (< eta)
 * with strictly smaller types; accept only if total inner volume decreases.
 * With recursive=false (reference profile P_acuan) eta is never consulted.
 * coldRule=false offers the whole catalog to every order, ignoring G_c (not used by the slides or the parity tests).
 */
export function packCustomerOrder(items, catalog, config, { recursive = true, coldRule = true } = {}) {
  const ctx = { log: [], attempts: 0, events: [] };

  const solve = (units, kinds, depth) => {
    const opened = packOpenCardboards(units, kinds, config, depth, ctx);
    if (!opened) return null;
    const cardboards = [];
    for (const state of opened) {
      const cardboard = makeCardboard('', units[0].customer, state.kind, state.placed);
      if (!recursive || cardboard.utilization >= config.eta) {
        cardboards.push(cardboard);
        continue;
      }
      const smaller = kinds.filter((t) => t.volume < state.kind.volume);
      ctx.log.push({ recursionStart: true, attempt: state.id, utilization: cardboard.utilization,
        smaller: smaller.map((t) => t.id) });
      const trial = smaller.length ? solve(state.placed.map((p) => p.item), smaller, depth + 1) : null;
      const accepted = trial !== null && trial.reduce((s, c) => s + c.kind.volume, 0) < state.kind.volume;
      ctx.events.push({ attempt: state.id, cardboard: state.kind.id, utilization: cardboard.utilization,
        trialUtilization: trial ? packingUtilization(trial) : null, accepted });
      ctx.log.push({ recursion: true, attempt: state.id, accepted, utilization: cardboard.utilization,
        volume: state.kind.volume, trialVolume: trial ? trial.reduce((s, c) => s + c.kind.volume, 0) : null,
        trialKinds: trial ? trial.map((c) => c.kind.id) : [] });
      cardboards.push(...(accepted ? trial : [cardboard]));
    }
    return cardboards;
  };

  const types = coldRule ? allowedCartonTypes(items, catalog) : catalog;
  const result = solve(items, sortedBy(types, (c) => [-c.volume, c.id]), 0);
  const cardboards = (result || []).map((c, n) =>
    makeCardboard(`${c.customer}-B${String(n + 1).padStart(3, '0')}`, c.customer, c.kind, c.placements));
  return { cardboards, complete: result !== null, log: ctx.log, events: ctx.events };
}

/** Stage 1 over all customers in ID order: the fixed cardboard profile P̂γ. */
export function runProductPacking(instance, config, options = {}) {
  const { units, catalog } = parsePackingInputs(instance);
  const customers = [...new Set(units.map((u) => u.customer))].sort();
  const cardboards = [];
  const failed = [];
  for (const customer of customers) {
    const result = packCustomerOrder(units.filter((u) => u.customer === customer), catalog, config, options);
    if (!result.complete) failed.push(customer);
    cardboards.push(...result.cardboards);
  }
  return { config, units, catalog, cardboards, failed, PVK: packingUtilization(cardboards) };
}
