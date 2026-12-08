// Numeric helpers that reproduce Python semantics used by ep-alns.
// Tuple comparison, stable "min by key", exact math.fsum and Decimal products.

/** Compare two Python-like tuples element by element (numbers, strings, booleans). */
export function compareTuples(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = typeof a[i] === 'boolean' ? Number(a[i]) : a[i];
    const y = typeof b[i] === 'boolean' ? Number(b[i]) : b[i];
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return a.length - b.length;
}

/** Return a comparator for Array.prototype.sort from a tuple key function. */
export const byKey = (key) => (a, b) => compareTuples(key(a), key(b));

/** Python sorted(values, key=key): stable, returns a new array. */
export const sortedBy = (values, key) => [...values].sort(byKey(key));

/** Python min(values, key=key): first element with the smallest key. */
export function minBy(values, key) {
  let best, bestKey;
  for (const value of values) {
    const k = key(value);
    if (bestKey === undefined || compareTuples(k, bestKey) < 0) {
      best = value;
      bestKey = k;
    }
  }
  return best;
}

export const product = (values) => values.reduce((a, b) => a * b, 1);

/** Exact port of CPython math.fsum (Shewchuk partials + half-even correction). */
export function fsum(values) {
  const partials = [];
  for (let x of values) {
    let i = 0;
    for (let y of partials) {
      if (Math.abs(x) < Math.abs(y)) [x, y] = [y, x];
      const hi = x + y;
      const lo = y - (hi - x);
      if (lo !== 0) partials[i++] = lo;
      x = hi;
    }
    partials.length = i;
    partials.push(x);
  }
  let n = partials.length;
  let hi = 0;
  let lo = 0;
  if (n > 0) {
    hi = partials[--n];
    while (n > 0) {
      const x = hi;
      const y = partials[--n];
      hi = x + y;
      lo = y - (hi - x);
      if (lo !== 0) break;
    }
    if (n > 0 && ((lo < 0 && partials[n - 1] < 0) || (lo > 0 && partials[n - 1] > 0))) {
      const y = lo * 2;
      const x = hi + y;
      if (y === x - hi) hi = x;
    }
  }
  return hi;
}

/** float(Decimal(str(a)) * Decimal(str(b))) for short decimal inputs. */
export function decimalProduct(a, b) {
  const parts = (v) => {
    const [whole, fraction = ''] = String(v).split('.');
    return [BigInt(whole + fraction), fraction.length];
  };
  const [ia, da] = parts(a);
  const [ib, db] = parts(b);
  return Number(ia * ib) / 10 ** (da + db);
}

/** math.isclose with the tolerances recorded in domain/routes.py. */
export function isClose(a, b, relTol, absTol) {
  return Math.abs(a - b) <= Math.max(relTol * Math.max(Math.abs(a), Math.abs(b)), absTol);
}
