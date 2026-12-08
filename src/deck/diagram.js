// Tiny SVG helpers for flow diagrams on text slides.

/** Wrap SVG content in a figure with a viewBox. */
export const svg = (width, height, content, caption = '') => `<figure class="figure">
  <svg class="flow" viewBox="0 0 ${width} ${height}" role="img">
    <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M0,1 L10,5 L0,9 z" fill="#474a52"/></marker></defs>${content}</svg>
  ${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;

/**
 * A labelled box. `lines` are extra text lines under the title.
 * kind: '' | 'key' (filled) | 'soft' (muted); tag: small accent label above the box.
 */
export function node(x, y, w, h, title, { lines = [], kind = '', tag = '', size = 17 } = {}) {
  const ty = y + (lines.length ? 28 : h / 2 + 6);
  return `<g class="node ${kind ? `is-${kind}` : ''}">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>
    ${tag ? `<text class="tag" x="${x}" y="${y - 8}">${tag}</text>` : ''}
    <text x="${x + w / 2}" y="${ty}" text-anchor="middle" font-size="${size}" font-weight="600">${title}</text>
    ${lines.map((l, i) => `<text x="${x + w / 2}" y="${ty + 22 + i * 19}" text-anchor="middle" font-size="14">${l}</text>`).join('')}
  </g>`;
}

/** Straight or polyline arrow through the given points. */
export const arrow = (...points) =>
  `<polyline class="edge" points="${points.map((p) => p.join(',')).join(' ')}" marker-end="url(#arr)"/>`;

/** Small caption text. */
export const note = (x, y, text, anchor = 'start') =>
  `<text class="note" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
