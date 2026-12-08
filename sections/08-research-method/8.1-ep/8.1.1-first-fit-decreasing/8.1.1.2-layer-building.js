// 8.1.1.2 Layer-building: EP priority (y, x, z).
import { mountPackingSim } from '../../../../src/simulations/packing-sim.js';

export default {
  number: '8.1.1.2',
  title: 'Layer-building (y, x, z)',
  slides: [{
    layout: 'sim',
    body: '',
    mount: (el, ctx) => mountPackingSim(el, ctx, { insertion: 'first', construction: 'layer' }),
  }],
};
