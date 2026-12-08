// 8.1.1.3 Column-building: EP priority (x, y, z).
import { mountPackingSim } from '../../../../src/simulations/packing-sim.js';

export default {
  number: '8.1.1.3',
  title: 'Column-building (x, y, z)',
  slides: [{
    layout: 'sim',
    body: '',
    mount: (el, ctx) => mountPackingSim(el, ctx, { insertion: 'first', construction: 'column' }),
  }],
};
