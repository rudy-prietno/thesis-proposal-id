// Promise-based access to the engine worker.

let worker = null;
let nextId = 0;
const pending = new Map();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const job = pending.get(data.id);
      if (!job) return;
      if ('progress' in data) return job.onProgress?.(data.progress);
      pending.delete(data.id);
      if (data.error) job.reject(new Error(data.error));
      else job.resolve(data.result);
    };
  }
  return worker;
}

/** Run a worker task; onProgress receives a fraction in [0, 1]. */
export function runInWorker(task, params = {}, onProgress) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject, onProgress });
    getWorker().postMessage({ id, task, params });
  });
}
