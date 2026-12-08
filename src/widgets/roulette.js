// Roulette wheel (Eq. 3.32): slices proportional to weights, needle at the draw ξ.

const polar = (cx, cy, r, turn) => {
  const a = turn * 2 * Math.PI - Math.PI / 2;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

/**
 * @param {string[]} names
 * @param {number[]} probabilities
 * @param {number} draw         ξ in [0, 1)
 * @param {number} selected     index of the chosen operator
 * @param {string[]} colors
 * @param {(p: number) => string} [format]  slice label
 */
export function rouletteSvg({ names, probabilities, draw, selected, colors, size = 250, format = (p) => `${(p * 100).toFixed(1)}%` }) {
  const c = size / 2;
  const r = c - 8;
  let start = 0;
  const slices = probabilities.map((p, i) => {
    const end = start + p;
    const [x1, y1] = polar(c, c, r, start);
    const [x2, y2] = polar(c, c, r, end);
    const large = p > 0.5 ? 1 : 0;
    const [lx, ly] = polar(c, c, r * 0.62, start + p / 2);
    const piece = p >= 0.9999 ? `<circle class="slice" cx="${c}" cy="${c}" r="${r}" fill="${colors[i]}"/>`
      : `<path class="slice ${i === selected ? 'is-selected' : ''}" fill="${colors[i]}"
          d="M${c},${c} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z"/>`;
    start = end;
    return { piece, label: `<text x="${lx}" y="${ly + 4}" text-anchor="middle">${format(p)}</text>`, name: names[i] };
  });
  const [nx, ny] = polar(c, c, r + 4, draw);
  return `<svg class="wheel" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    ${slices.filter((_, i) => i !== selected).map((s) => s.piece).join('')}${slices[selected]?.piece ?? ''}${slices.map((s) => s.label).join('')}
    <line class="needle" x1="${c}" y1="${c}" x2="${nx}" y2="${ny}"/>
    <circle cx="${c}" cy="${c}" r="4" fill="var(--accent)"/></svg>`;
}
