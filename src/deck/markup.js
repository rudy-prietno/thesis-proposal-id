// Small helpers for writing slide content as HTML strings.
// Maths is written as raw TeX in tagged templates: eq`\min f(x)` (single backslashes).

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const rawTex = (strings, values) => String.raw({ raw: strings.raw }, ...values);

/** Display equation; optional thesis reference via eqRef('3.1'). */
export const eq = (strings, ...values) =>
  `<div class="eq" data-tex="${escapeAttr(rawTex(strings, values))}" data-display="1"></div>`;

/** Inline maths. */
export const m = (strings, ...values) => `<span data-tex="${escapeAttr(rawTex(strings, values))}"></span>`;

/** Same as `m`, for TeX held in a variable. */
export const tex = (source, display = false) =>
  `<span data-tex="${escapeAttr(source)}"${display ? ' data-display="1"' : ''}></span>`;

/** Render every [data-tex] element under root with KaTeX. */
export function renderMath(root) {
  if (!window.katex) return;
  for (const el of root.querySelectorAll('[data-tex]')) {
    window.katex.render(el.dataset.tex, el, {
      displayMode: el.dataset.display === '1',
      throwOnError: false,
      strict: false,
    });
  }
}

/** Simple table from header labels and row arrays (cells are HTML strings). */
export function table(headers, rows, { className = 'table', numeric = [] } = {}) {
  const cls = (i) => (numeric.includes(i) ? ' class="num"' : '');
  return `<table class="${className}"><thead><tr>${headers.map((h, i) => `<th${cls(i)}>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${cls(i)}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

/** Number formatting used across slides (Indonesian separators). */
export const idr = (v, digits = 2) => `Rp${v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const num = (v, digits = 0) => v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const pct = (v, digits = 1) => `${num(v * 100, digits)}%`;
