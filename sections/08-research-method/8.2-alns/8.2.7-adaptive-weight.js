// 8.2.7 Adaptive Weight Adjustment — Pers. 3.32, 3.36–3.37; same iteration t as 8.2.4–8.2.6.
import { mountAdaptiveWeights } from '../../../src/simulations/adaptive-weights.js';

export default {
  number: '8.2.7',
  title: 'Adaptive Weight Adjustment',
  slides: [{
    body: '',
    mount: (el) => mountAdaptiveWeights(el),
  }],
};
