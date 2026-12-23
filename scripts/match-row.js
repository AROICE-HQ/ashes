// A row of matches inside a page of text, with one alight. Used by the years
// left and visits left pages.

import { THICK, CELL, colours, drawMatches, fire, fit } from './shared/match-field.js';

const PAD = 90; // the canvas is this much wider at each side, as in match-row.css

/** Fills `box`, a .life element. `show(total, front, { from, sure })` draws that many matches
 *  with `front` of them burnt. Those from number `sure` on are faint. */
export function matchRow(box) {
  const canvas = box.querySelector('canvas');
  const flame = box.querySelector('.flame');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const image = new Image();
  let total = 1;
  let sure;
  let grid;
  let ctx;
  let color;
  let waiting;

  function measure() {
    color = colours();
    const w = box.clientWidth;
    // Rows of at most sixty when there is room, and thirty on a phone.
    const across = w < 520 ? 30 : 60;
    const rows = Math.ceil(total / across);
    const x = w / across;
    const head = x * 0.76;
    const long = Math.min(head * (CELL[1] / THICK) * 1.05, 130);
    const y = long + 34;
    box.style.height = `${Math.round(y * rows)}px`;
    grid = { years: total, sure, rows, across, w, height: y * rows, x, y, long, scale: head / THICK, base: 10, pad: PAD };
    ctx = fit(canvas, grid);
    flame.style.height = `${Math.round(Math.min(110, long * 0.5))}px`;
  }

  const embers = fire({ years: total, grid: () => grid, still: () => still.matches, paint: ({ front, sparks, lift }) => {
    if (!image.naturalWidth) return;
    const [fx, tip] = drawMatches(ctx, { grid, image, color, front, lift, sparks, char: flame.lastElementChild });
    flame.style.transform = `translate(${fx}px, ${tip}px)`;
    flame.hidden = false;
  } });

  function show(count, front, options = {}) {
    if (!image.naturalWidth) { waiting = [count, front, options]; return; }
    total = count;
    sure = options.sure;
    measure();
    embers.resize(total);
    embers.burn(front, options);
  }

  document.addEventListener('ashes:theme', () => { measure(); embers.show(); });
  new ResizeObserver(() => { if (box.clientWidth !== grid.w) { measure(); embers.show(); } }).observe(box);
  measure();
  image.onload = () => { if (waiting) show(...waiting); };
  image.src = '/assets/brand/match-years.webp';
  return { show, label: (text) => canvas.setAttribute('aria-label', text) };
}
