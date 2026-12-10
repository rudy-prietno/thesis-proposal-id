// 8.1.2.1 Best Fit — playback with every feasible candidate shown, then the four q settings (FF ×3 and BF) side by side.
import { mountPackingSim } from '../../../../src/simulations/packing-sim.js';
import { mountPackingCompare } from '../../../../src/simulations/packing-compare.js';

export default {
  number: '8.1.2.1',
  title: 'Best Fit (BF)',
  slides: [
    {
      subtitle: 'semua kandidat layak dinilai',
      layout: 'sim',
      body: '',
      mount: (el, ctx) => mountPackingSim(el, ctx, { insertion: 'best', construction: 'wall', show: 'candidates' }),
    },
    {
      // Compares FF and BF, so the trail stops at EP and the title names the comparison instead of "Best Fit".
      title: 'Perbandingan Empat pengaturan EP',
      crumbsOf: '8.1.2',
      layout: 'sim',
      body: '',
      // Same order, recursion and η as the FF comparison after 8.1.1.3, with BF added as the fourth setting.
      mount: (el, ctx) => mountPackingCompare(el, ctx, {
        configs: [['first', 'wall'], ['first', 'layer'], ['first', 'column'], ['best', 'wall']], customer: 'DEMO17', recursive: true,
      }),
    },
  ],
};
