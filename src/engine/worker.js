// Module worker for the heavy Stage 2 work, so slides never freeze.
// Tasks: 'stage2' → Stage 1 profile + X0 of one instance; 'alns' → one seeded ALNS run on that X0.
// Both take params.instance, a key of src/data/instances.js.

import { DEFAULT_INSTANCE, instanceData } from '../data/instances.js';
import { makeConfig, runProductPacking } from './packing.js';
import { constructInitialSolution } from './construction.js';
import { optimize } from './alns.js';

const stage2 = new Map();

function runStage2(key = DEFAULT_INSTANCE) {
  if (!stage2.has(key)) {
    const instance = instanceData(key);
    const started = performance.now();
    const packing = runProductPacking(instance, makeConfig('first', 'wall', 0.7));
    const x0 = constructInitialSolution(instance, packing);
    stage2.set(key, { packing, x0, seconds: (performance.now() - started) / 1000 });
  }
  return stage2.get(key);
}

/** Drop per-placement traces and precedence edges before posting (keeps messages small). */
const slimLoad = ({ vehicle, route, placements, unloading, errors, steps }) => {
  const failed = steps.find((s) => !s.chosen);
  return { vehicle, route, placements, unloading, errors,
    failed: failed ? { box: failed.box, rejected: failed.rejected } : null };
};

const TASKS = {
  stage2: ({ instance } = {}) => runStage2(instance),
  alns: ({ iterations, stagnation, seed, instance = DEFAULT_INSTANCE }, progress) => {
    const { packing, x0 } = runStage2(instance);
    const started = performance.now();
    const result = optimize(instanceData(instance), packing, x0, { iterations, stagnation, seed, onProgress: progress });
    result.seconds = (performance.now() - started) / 1000;
    result.params = { iterations, stagnation, seed, instance };
    result.loads = result.loads.map(slimLoad);
    for (const row of result.history) {
      row.candidateLoads = row.candidateLoads.map(slimLoad);
      row.candidateAllLoads = row.candidateAllLoads.map(slimLoad);
    }
    return result;
  },
};

self.onmessage = ({ data: { id, task, params } }) => {
  try {
    const progress = (done, total) => self.postMessage({ id, progress: done / total });
    self.postMessage({ id, result: TASKS[task](params, progress) });
  } catch (error) {
    self.postMessage({ id, error: error.message });
  }
};
