// Shared Stage 2 results: X0 is computed once per instance; one ALNS run is shared by every
// ALNS slide, together with the chosen instance and the iteration currently being inspected.

import { runInWorker } from '../engine/client.js';
import { DEFAULT_INSTANCE } from '../data/instances.js';

const stage2 = new Map();

/** Stage 1 profile (FF-wall, eta 0.7) and X0 of one instance (default: the one chosen on the ALNS slides). */
export function getStage2(instance = alnsSession.params.instance) {
  if (!stage2.has(instance)) stage2.set(instance, runInWorker('stage2', { instance }));
  return stage2.get(instance);
}
export const warmUpStage2 = () => { getStage2(DEFAULT_INSTANCE); };

const DEFAULT_PARAMS = { iterations: 200, stagnation: 200, seed: 0, instance: DEFAULT_INSTANCE };
const runs = new Map(); // finished or running ALNS runs by parameters, so switching back is instant

/** One ALNS session: parameters (including the instance), the run promise and the inspected iteration t. */
export const alnsSession = {
  params: { ...DEFAULT_PARAMS },
  run: null,
  promise: null,
  iteration: 0,
  listeners: new Set(),
  progressListeners: new Set(),

  /** Start (or reuse) a run for the given parameters. */
  start(params = this.params) {
    params = { ...DEFAULT_PARAMS, ...params };
    const same = this.promise && Object.keys(DEFAULT_PARAMS).every((k) => params[k] === this.params[k]);
    if (same) return this.promise;
    this.params = params;
    this.run = null;
    this.iteration = 0;
    this.emit();
    const key = JSON.stringify(params);
    if (!runs.has(key)) {
      runs.set(key, getStage2(params.instance)
        .then(() => runInWorker('alns', params, (p) => this.progressListeners.forEach((f) => f(p)))));
    }
    const promise = runs.get(key).then((run) => {
      if (this.promise !== promise) return run;
      this.run = run;
      this.iteration = bestIteration(run);
      this.emit();
      return run;
    });
    this.promise = promise;
    return promise;
  },

  /** Switch every ALNS slide to another instance (key of src/data/instances.js). */
  setInstance(instance) {
    if (instance !== this.params.instance) this.start({ ...this.params, instance });
  },

  setIteration(t) {
    if (!this.run) return;
    this.iteration = Math.min(Math.max(t, 0), this.run.history.length - 1);
    this.emit();
  },

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  onProgress(fn) {
    this.progressListeners.add(fn);
    return () => this.progressListeners.delete(fn);
  },

  emit() {
    this.listeners.forEach((fn) => fn(this));
  },
};

/** The iteration that produced the final best solution X* (last score 5; t = 0 when X0 was never improved). */
export function bestIteration(run) {
  const t = run.history.findLastIndex((h) => h.score === 5);
  return t >= 0 ? t : 0;
}
