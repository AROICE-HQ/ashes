// Draws a row of real matches, one for each year of a life. Used by the
// website's opening and by the "Your matches" background, which each decide
// how large the row is and pass it in as a grid:
//   { years, rows, across, w, height, x, y, long, scale, base }
// and, where the row doesn't reach the edges of the page, `pad`: room to draw at each side.

export const CELL = [220, 560]; // one match in the picture of all of them
export const THICK = 51; // how wide the head is in that picture
export const ABOVE = 90; // room around the matches for sparks and the glow
export const BELOW = 40;
const KINDS = 10;
const HEAD = 72; // how much of a match, from the top, is its head

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const kindOf = (i) => Math.floor(hash(i + 40) * KINDS);
const STRAIGHT = Array.from({ length: 200 }, (_, i) => i + 1000).find((i) => kindOf(i) === 0);

/** The page's own colours, read again whenever the theme changes. */
export function colours() {
  const css = getComputedStyle(document.documentElement);
  const get = (n) => css.getPropertyValue(n).trim();
  return { ash: get('--ash-rgb'), ember: get('--ember-rgb'), hot: get('--hot-rgb'), soft: get('--soft'), light: css.colorScheme === 'light' };
}

/** Sizes the canvas for the grid and the screen. */
export function fit(canvas, { w, height, pad = 0 }) {
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round((w + pad * 2) * ratio);
  canvas.height = Math.round((height + ABOVE + BELOW) * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, pad * ratio, ABOVE * ratio);
  return ctx;
}

/** Where a match stands: the middle of its foot. */
export const foot = (grid, i) => [
  (i % grid.across + 0.5) * grid.x + (hash(i) - 0.5) * grid.x * 0.12,
  (Math.floor(i / grid.across) + 1) * grid.y - grid.base,
];

/** The match at a point on the canvas, or -1. */
export function matchAt(grid, x, y) {
  const row = y - ABOVE;
  const i = Math.floor(row / grid.y) * grid.across + Math.floor(x / grid.x);
  return row >= 0 && row < grid.height && x >= 0 && x < grid.w && i < grid.years ? i : -1;
}

/** The top is drawn to scale and only the stick is stretched to length. */
function match(ctx, { scale, long }, image, i, row, from = 0, to = 1) {
  const sx = kindOf(i) * CELL[0];
  const sy = row * CELL[1];
  const w = CELL[0] * scale;
  const top = HEAD * scale;
  const cut = (a, b, y0, y1) => ctx.drawImage(image, sx, sy + a, CELL[0], b - a, -w / 2, y0, w, y1 - y0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w, -long + from * long, w * 2, (to - from) * long);
  ctx.clip();
  if (row) cut(4, CELL[1], -long, 0); // clear of the row above
  else { cut(0, HEAD, -long, -long + top); cut(HEAD, CELL[1], -long + top, 0); }
  ctx.restore();
}

/** How far down this year's match has burnt, from its tip. */
const burntTo = (part) => 0.05 + part * 0.86;

/** `front` is how many years have burnt, with a fraction for this one, or -1
 *  for matches nobody has lit. Returns where the flame stands, if anywhere. */
export function drawMatches(ctx, { grid, image, color, front, lift, sparks = [] }) {
  const { years, w, height, long, x, pad = 0 } = grid;
  const lit = front >= 0;
  const at = lit ? Math.min(years - 1, Math.floor(front)) : -1;
  const part = Math.min(1, front - at);
  const [fx, fy] = foot(grid, Math.max(0, at));
  const tip = fy - long * (1 - burntTo(part));
  const all = () => ctx.fillRect(-pad, -ABOVE, w + pad * 2, height + ABOVE + BELOW);
  ctx.clearRect(-pad, -ABOVE, w + pad * 2, height + ABOVE + BELOW);

  for (let i = 0; i < years; i++) {
    const [mx, my] = foot(grid, i);
    ctx.save();
    ctx.translate(mx, my - lift[i] * 12);
    ctx.rotate((hash(i + 7) - 0.5) * 0.024);
    if (i > at) match(ctx, grid, image, i, 0);
    else if (i < at) {
      if (hash(i + 3) > 0.5) ctx.scale(-1, 1);
      match(ctx, grid, image, i, 1);
    } else { match(ctx, grid, image, i, 0, burntTo(part)); ctx.save(); ctx.scale(0.86, 1); match(ctx, grid, image, STRAIGHT, 1, 0, burntTo(part)); ctx.restore(); }
    ctx.restore();
  }

  // The flame is the only light, so the rows darken away from it.
  ctx.globalCompositeOperation = 'source-atop';
  const deep = color.light ? 0.12 : 0.66;
  if (!lit) {
    ctx.fillStyle = `rgba(12,6,2,${deep * 0.72})`;
    all();
    ctx.globalCompositeOperation = 'source-over';
    return null;
  }
  const reach = Math.max(w * 0.6, 420);
  if (!color.light) { ctx.fillStyle = 'rgba(176,84,10,.2)'; all(); }
  const dark = ctx.createRadialGradient(fx, tip, 0, fx, tip, reach);
  dark.addColorStop(0, 'rgba(12,6,2,0)');
  dark.addColorStop(0.12, `rgba(12,6,2,${deep * 0.18})`);
  dark.addColorStop(0.5, `rgba(12,6,2,${deep * 0.72})`);
  dark.addColorStop(1, `rgba(12,6,2,${deep})`);
  ctx.fillStyle = dark;
  all();
  const warm = ctx.createRadialGradient(fx, tip, 0, fx, tip, Math.max(150, long * 1.1));
  warm.addColorStop(0, `rgba(${color.hot},.36)`);
  warm.addColorStop(0.4, `rgba(${color.hot},.18)`);
  warm.addColorStop(1, `rgba(${color.hot},0)`);
  ctx.fillStyle = warm;
  all();

  // Behind them: flakes of ash on the ground, and the glow on it.
  ctx.globalCompositeOperation = 'destination-over';
  for (let i = 0; i < at * 7; i++) {
    const [ax, ay] = foot(grid, Math.floor(i / 7));
    ctx.fillStyle = `rgba(${color.ash},${0.2 + hash(i + 90) * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(ax + (hash(i + 60) - 0.5) * x * 1.8, ay - 1 + hash(i + 70) * 7, 0.6 + hash(i + 80) ** 3 * 3, 0.5 + hash(i + 85) * 0.7, (hash(i + 95) - 0.5) * 1.2, 0, 7);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(fx, fy + 4);
  ctx.scale(1, 0.13);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, long * 0.9);
  pool.addColorStop(0, `rgba(${color.hot},.5)`);
  pool.addColorStop(1, `rgba(${color.hot},0)`);
  ctx.fillStyle = pool;
  ctx.fillRect(-long, -long, long * 2, long * 2);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';

  for (const s of sparks) {
    ctx.fillStyle = `rgba(${s.life > 0.5 ? color.ember : color.hot},${s.life})`;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  return [fx, tip];
}

/** Moves the fire, the sparks and the raised match. `paint` is called with the
 *  current state for each frame, and nothing runs once everything is at rest. */
export function fire({ years, paint, grid, still }) {
  let front = 0;
  let sparks = [];
  let lift = new Float32Array(years);
  let pointed = -1;
  let frame = 0;
  const show = () => paint({ front, sparks, lift });
  const moving = () => lift.some((v, i) => Math.abs(v - (i === pointed ? 1 : 0)) > 0.01);
  const raise = (dt) => { for (let i = 0; i < lift.length; i++) lift[i] += ((i === pointed ? 1 : 0) - lift[i]) * Math.min(1, dt * 14); };

  /** Burn (or, for someone younger, unburn) to this many years. */
  function burn(target, { from = front, at = false } = {}) {
    cancelAnimationFrame(frame);
    frame = 0;
    if (at || still()) { front = target; sparks = []; show(); return; }
    const began = performance.now();
    const lasts = 1000 + Math.min(2000, Math.abs(target - from) * 60);
    let before = began;
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - began) / lasts));
      const dt = Math.max(0, Math.min(50, t - before)) / 1000;
      before = t;
      front = from + (target - from) * (1 - (1 - p) ** 3);
      if (p < 0.8 && target > from) {
        const g = grid();
        const [sx, sy] = foot(g, Math.min(g.years - 1, Math.floor(front)));
        for (let n = 0; n < 2; n++) sparks.push({ x: sx, y: sy - g.long * (0.4 + Math.random() * 0.6), vx: (Math.random() - 0.6) * 40, vy: -30 - Math.random() * 70, size: 1 + Math.random() * 2, life: 1 });
      }
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.9; }
      sparks = sparks.filter((s) => s.life > 0);
      raise(dt);
      show();
      frame = p < 1 || sparks.length || moving() ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }

  /** Raises one match, or none with -1. Says whether that changed anything. */
  function point(i) {
    if (i === pointed) return false;
    pointed = i;
    if (still()) { raise(1); show(); return true; }
    if (frame) return true;
    let before = performance.now();
    const step = (t) => {
      raise(Math.max(0, Math.min(50, t - before)) / 1000);
      before = t;
      show();
      frame = moving() ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
    return true;
  }

  return {
    burn, point, show,
    resize: (n) => { if (n !== lift.length) { lift = new Float32Array(n); pointed = -1; } },
    stop: () => cancelAnimationFrame(frame),
    get pointed() { return pointed; },
  };
}
