// SVG route map: depot, customers and directed routes per vehicle.
// Straight segments are only illustrative; distances come from the directed matrix.

import { categorical } from '../viewer/palette.js';

const NS = 'http://www.w3.org/2000/svg';
let mapCount = 0; // marker ids must be unique per map: several maps with different colours share one page
const DEPOT_R = 13; // radius of the depot badge; arrows into the depot stop at its rim

/** Warehouse glyph (pitched roof, wall, roller door) centred on (0, 0), drawn inside the dark depot badge. */
const DEPOT_ICON = `<circle r="${DEPOT_R}" class="depot__badge"/>
  <path d="M-7.5,-1.5 L0,-7.5 L7.5,-1.5 V7 H-7.5 Z" class="depot__house"/>
  <path d="M-3.5,7 V1.5 H3.5 V7 M-3.5,3.4 H3.5 M-3.5,5.2 H3.5" class="depot__door"/>`;

export class RouteMap {
  /**
   * @param {HTMLElement} host
   * @param {object} instance  Demo instance (customers with latitude/longitude).
   * @param {string[]} vehicleIds  Fleet order, used for stable route colours.
   */
  constructor(host, instance, vehicleIds, { width = 520, height = 440, pad = 26, labels = true, color = null } = {}) {
    this.vehicleIds = vehicleIds;
    this.labels = labels;
    this.fixedColor = color; // one colour for every route (e.g. "before" vs "candidate" panels)
    this.uid = `m${++mapCount}`;
    const nodes = instance.customers;
    const lat0 = nodes.reduce((s, c) => s + c.latitude, 0) / nodes.length;
    const kx = Math.cos((lat0 * Math.PI) / 180);
    const xs = nodes.map((c) => c.longitude * kx);
    const ys = nodes.map((c) => -c.latitude);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const s = Math.min((width - 2 * pad) / (maxX - minX), (height - 2 * pad) / (maxY - minY));
    const ox = (width - s * (maxX - minX)) / 2;
    const oy = (height - s * (maxY - minY)) / 2;
    this.pos = new Map(nodes.map((c, i) => [c.id, [ox + (xs[i] - minX) * s, oy + (ys[i] - minY) * s]]));

    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    this.svg.setAttribute('class', 'map');
    this.svg.innerHTML = `<defs>${vehicleIds.map((id, i) => `<marker id="${this.uid}-arrow-${id}" viewBox="0 0 10 10" refX="9" refY="5"
      markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${color ?? categorical(i)}"/></marker>`).join('')}</defs>
      <g class="routes"></g><g class="nodes"></g>`;
    host.append(this.svg);
    this.customers = nodes.filter((c) => c.id !== '0').map((c) => c.id);
    // Small maps (e.g. the three ALNS panels) get a smaller badge so it does not cover nearby customers.
    this.depotScale = Math.max(0.7, Math.min(1, height / 420));
    this.depotR = DEPOT_R * this.depotScale;
    this.depotLabel = this.placeDepotLabel();
  }

  /**
   * Put the "Depot" label on the side of the badge that covers the fewest customers and customer numbers;
   * among equally clear sides, the one farthest from any customer.
   */
  placeDepotLabel() {
    const [dx, dy] = this.pos.get('0');
    const r = this.depotR;
    const w = 34; const h = 12; // approximate box of "Depot" at 12 px
    const sides = [
      { x: -r - 5, y: 4, anchor: 'end' },      // left
      { x: r + 5, y: 4, anchor: 'start' },     // right
      { x: 0, y: r + 13, anchor: 'middle' },   // below
      { x: 0, y: -r - 5, anchor: 'middle' },   // above
    ];
    const boxOf = (o) => {
      const x0 = dx + o.x - (o.anchor === 'end' ? w : o.anchor === 'middle' ? w / 2 : 0);
      return [x0, dy + o.y - h + 2, x0 + w, dy + o.y + 2];
    };
    // Each customer occupies its dot plus, when labelled, the number to its right.
    const taken = this.customers.map((c) => {
      const [x, y] = this.pos.get(c);
      return [x - 6, y - 6, x + (this.labels ? 24 : 6), y + 6];
    });
    const hits = (b) => taken.filter((t) => b[0] < t[2] && t[0] < b[2] && b[1] < t[3] && t[1] < b[3]).length;
    const clearance = (b) => Math.min(...taken.map((t) =>
      Math.hypot(Math.max(0, t[0] - b[2], b[0] - t[2]), Math.max(0, t[1] - b[3], b[1] - t[3]))));
    const score = sides.map((o) => ({ o, hits: hits(boxOf(o)), gap: clearance(boxOf(o)) }));
    return score.reduce((best, c) => (c.hits < best.hits || (c.hits === best.hits && c.gap > best.gap) ? c : best)).o;
  }

  color(vehicleId) {
    return this.fixedColor ?? categorical(this.vehicleIds.indexOf(vehicleId));
  }

  /**
   * @param {object} routes   { vehicleId: [customer, ...] }
   * @param {object} [marks]  { served, removed, inserted, current } as Sets/arrays of customer IDs;
   *                           onlyServed hides every customer that is not on a drawn route; `only` (customer IDs)
   *                           hides every customer outside that list
   * @param {object} [ghost]  Optional routes drawn dashed underneath (e.g. the previous plan).
   */
  draw(routes, { served, removed = [], inserted = [], current = [], onlyServed = false, only = null } = {}, ghost = null) {
    const servedSet = new Set(served ?? Object.values(routes).flat());
    if (only) only = new Set(only);
    const sets = { removed: new Set(removed), inserted: new Set(inserted), current: new Set(current) };
    const leg = (a, b, id, cls) => {
      const [x1, y1] = this.pos.get(a);
      const [x2, y2] = this.pos.get(b);
      const gap = b === '0' ? this.depotR + 3 : 9;
      const k = Math.max(0, 1 - gap / (Math.hypot(x2 - x1, y2 - y1) || 1));
      const marker = cls ? '' : `marker-end="url(#${this.uid}-arrow-${id})"`;
      return `<line class="route ${cls}" stroke="${this.color(id)}" x1="${x1}" y1="${y1}"
        x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}" ${marker}/>`;
    };
    const routeLines = (rs, cls) => Object.entries(rs).filter(([, v]) => v.length).map(([id, v]) => {
      const stops = ['0', ...v, '0'];
      return stops.slice(1).map((c, n) => leg(stops[n], c, id, cls)).join('');
    }).join('');
    this.svg.querySelector('.routes').innerHTML = (ghost ? routeLines(ghost, 'is-ghost') : '') + routeLines(routes, '');

    const [dx, dy] = this.pos.get('0');
    const lab = this.depotLabel;
    const nodes = [`<g class="depot"><g transform="translate(${dx} ${dy}) scale(${this.depotScale})">${DEPOT_ICON}</g>
      <text x="${dx + lab.x}" y="${dy + lab.y}" text-anchor="${lab.anchor}">Depot</text></g>`];
    for (const c of this.customers) {
      if ((onlyServed && !servedSet.has(c)) || (only && !only.has(c))) continue;
      const [x, y] = this.pos.get(c);
      const cls = ['customer', servedSet.has(c) && 'is-served', sets.removed.has(c) && 'is-removed',
        sets.inserted.has(c) && 'is-inserted', sets.current.has(c) && 'is-current'].filter(Boolean).join(' ');
      const cross = sets.removed.has(c) ? `<path class="cross" d="M${x - 2.6},${y - 2.6}l5.2,5.2M${x + 2.6},${y - 2.6}l-5.2,5.2"/>` : '';
      nodes.push(`<g class="${cls}"><circle cx="${x}" cy="${y}" r="5.5"/>${cross}${this.labels
        ? `<text x="${x + 8}" y="${y + 4}">${c.replace('C', '')}</text>` : ''}</g>`);
    }
    this.svg.querySelector('.nodes').innerHTML = nodes.join('');
  }
}
