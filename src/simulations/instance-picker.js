// Instance choice shared by every ALNS simulation (8.2.1, 8.2.4–8.2.7), shown as buttons on the crumb line of the slide header.
// Choosing one switches X0 and the shared ALNS run on all those slides.

import { INSTANCES, instanceInfo, instanceProducts, instanceDetail } from '../data/instances.js';
import { alnsSession } from './shared-runs.js';

const LABEL = 'Instans';

/**
 * Put the picker in the header of the slide that holds `root`, or in `host` when given
 * (8.2.1 shows it at the top of its side panel). Returns a dispose function.
 */
export function mountInstancePicker(root, { host = null } = {}) {
  const head = host ?? root.closest('.slide')?.querySelector('.slide__head');
  if (!head) return () => {};
  const el = document.createElement('div');
  el.className = host ? 'inst-pick inst-pick--panel' : 'inst-pick';
  el.innerHTML = `<div class="inst-pick__row"><span class="label">${LABEL}</span>${INSTANCES.map((r) =>
    `<button class="inst-btn" data-key="${r.key}" title="${instanceDetail(r)}"><b>${r.no} · ${r.name}</b>
      <small>${instanceProducts(r)}</small></button>`).join('')}</div>`;
  head.append(el);
  const sync = () => {
    const r = instanceInfo(alnsSession.params.instance);
    el.querySelectorAll('.inst-btn').forEach((b) => b.classList.toggle('is-on', b.dataset.key === r.key));
  };
  el.addEventListener('click', (e) => {
    const button = e.target.closest('.inst-btn');
    if (button) alnsSession.setInstance(button.dataset.key);
  });
  sync();
  const off = alnsSession.subscribe(sync);
  return () => { off(); el.remove(); };
}
