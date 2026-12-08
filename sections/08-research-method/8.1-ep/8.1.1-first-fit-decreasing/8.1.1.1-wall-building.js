// 8.1.1.1 Wall-building: EP priority (z, x, y).
import { mountPackingSim } from '../../../../src/simulations/packing-sim.js';

export default {
  number: '8.1.1.1',
  title: 'Wall-building (z, x, y)',
  slides: [{
    layout: 'sim',
    body: '',
    mount: (el, ctx) => mountPackingSim(el, ctx, { insertion: 'first', construction: 'wall' }),
  }],
};
