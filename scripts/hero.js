// The opening. Eighty matches, one for each year. The years already lived are
// ash, and this year's match has burnt down as far as the year has gone. A
// birth date typed here is used to draw this picture and nothing else. It is
// never stored or sent.

import { birthday } from './shared/birthday.js';
import { addYears, fullYears, weekOf } from './shared/time.js';

const YEARS = 80;
const TOTAL = YEARS * 52;
const EXAMPLE = 30.4;
const ABOVE = 90; // room around the matches for sparks and the glow
const BELOW = 40;
const CELL = [220, 560]; // one match in the picture of all of them
const KINDS = 10;
const HEAD = 72; // how much of a match, from the top, is its head
const box = document.querySelector('.life');
const canvas = box.querySelector('canvas');
const ctx = canvas.getContext('2d');
const flame = box.querySelector('.flame');
const ages = document.querySelector('.life-ages');
const says = document.getElementById('life-says');
const title = document.getElementById('hero-title');
const opening = title.textContent;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const number = (n) => n.toLocaleString('en-US');

let grid;
let color;
let front = 0; // how far the fire has reached, in years
let target = EXAMPLE;
let dob = null;
let problem = '';
let pointed = -1;
let sparks = [];
let frame = 0;
const lift = new Float32Array(YEARS); // the match under the pointer rises

function measure() {
  const css = getComputedStyle(document.documentElement);
  const get = (n) => css.getPropertyValue(n).trim();
  color = { ash: get('--ash-rgb'), ember: get('--ember-rgb'), hot: get('--hot-rgb'), soft: get('--soft'), light: css.colorScheme === 'light' };

  // Wide: one row. Narrow: four rows of twenty.
  const rows = narrow.matches ? 4 : 1;
  const across = YEARS / rows;
  const w = box.clientWidth;
  const x = w / across;
  const head = x * 0.76;
  const tall = head * (CELL[1] / 51); // the true proportions of a match
  box.style.height = rows > 1 ? `${Math.round((tall * 1.05 + 58) * rows)}px` : '';
  const height = box.clientHeight;
  const y = height / rows;
  // Wide screens can take a longer match, as long as it still looks like one.
  const long = rows > 1 ? tall * 1.05 : Math.min(tall * 1.85, Math.max(tall, height * 0.72));
  grid = { rows, across, w, height, x, y, long, scale: head / 51 };
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round((height + ABOVE + BELOW) * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, ABOVE * ratio);
  flame.style.height = `${Math.round(Math.min(130, long * 0.46))}px`;

  ages.hidden = rows > 1;
  if (!ages.children.length) {
    ages.append(...Array.from({ length: 8 }, (_, i) => Object.assign(document.createElement('span'), { textContent: i ? i * 10 : 'Born' })));
  }
  [...ages.children].forEach((el, i) => { el.style.left = `${(i * 10 / YEARS) * 100}%`; });
}

/** Where a match stands: the middle of its foot. */
const foot = (i) => [
  (i % grid.across + 0.5) * grid.x + (hash(i) - 0.5) * grid.x * 0.12,
  (Math.floor(i / grid.across) + 1) * grid.y - (grid.rows > 1 ? 26 : 10),
];

/** The top is drawn to scale and only the stick is stretched to length. */
function match(i, row, from = 0, to = 1) {
  const { scale, long } = grid;
  const kind = Math.floor(hash(i + 40) * KINDS);
  const sx = kind * CELL[0];
  const sy = row * CELL[1];
  const w = CELL[0] * scale;
  const top = HEAD * scale;
  const cut = (a, b, y0, y1) => ctx.drawImage(matches, sx, sy + a, CELL[0], b - a, -w / 2, y0, w, y1 - y0);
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

function paint() {
  const { w, height, long, x } = grid;
  const at = Math.min(YEARS - 1, Math.floor(front));
  const part = Math.min(1, front - at);
  const [fx, fy] = foot(at);
  const tip = fy - long * (1 - burntTo(part));
  ctx.clearRect(0, -ABOVE, w, height + ABOVE + BELOW);
  if (!matches.naturalWidth) return;

  for (let i = 0; i < YEARS; i++) {
    const [mx, my] = foot(i);
    ctx.save();
    ctx.translate(mx, my - lift[i] * 12);
    ctx.rotate((hash(i + 7) - 0.5) * 0.024);
    if (i > at) match(i, 0);
    else if (i < at) {
      if (hash(i + 3) > 0.5) ctx.scale(-1, 1);
      match(i, 1);
    } else { match(i, 0, burntTo(part)); ctx.save(); ctx.scale(0.86, 1); match(STRAIGHT, 1, 0, burntTo(part)); ctx.restore(); }
    ctx.restore();
  }

  // The flame is the only light, so the rows darken away from it.
  ctx.globalCompositeOperation = 'source-atop';
  const reach = Math.max(w * 0.6, 420);
  if (!color.light) { ctx.fillStyle = 'rgba(176,84,10,.2)'; ctx.fillRect(0, -ABOVE, w, height + ABOVE + BELOW); }
  const dark = ctx.createRadialGradient(fx, tip, 0, fx, tip, reach);
  const deep = color.light ? 0.12 : 0.66;
  dark.addColorStop(0, 'rgba(12,6,2,0)');
  dark.addColorStop(0.12, `rgba(12,6,2,${deep * 0.18})`);
  dark.addColorStop(0.5, `rgba(12,6,2,${deep * 0.72})`);
  dark.addColorStop(1, `rgba(12,6,2,${deep})`);
  ctx.fillStyle = dark;
  ctx.fillRect(0, -ABOVE, w, height + ABOVE + BELOW);
  const warm = ctx.createRadialGradient(fx, tip, 0, fx, tip, Math.max(150, long * 1.1));
  warm.addColorStop(0, `rgba(${color.hot},.36)`);
  warm.addColorStop(0.4, `rgba(${color.hot},.18)`);
  warm.addColorStop(1, `rgba(${color.hot},0)`);
  ctx.fillStyle = warm;
  ctx.fillRect(0, -ABOVE, w, height + ABOVE + BELOW);

  // Behind them: flakes of ash on the ground, and the glow on it.
  ctx.globalCompositeOperation = 'destination-over';
  for (let i = 0; i < at * 7; i++) {
    const [ax, ay] = foot(Math.floor(i / 7));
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
  if (grid.rows > 1) {
    ctx.fillStyle = color.soft;
    ctx.font = '14px "Plex Mono", monospace';
    for (let r = 0; r < grid.rows; r++) ctx.fillText(r ? r * grid.across : 'Born', 6, (r + 1) * grid.y - 6);
  }
  flame.style.transform = `translate(${fx}px, ${tip}px)`;
  flame.hidden = false;
}

/** Burn (or, for someone younger, unburn) to this moment. */
function burn() {
  cancelAnimationFrame(frame);
  if (still.matches) { front = target; sparks = []; paint(); return; }
  const from = front;
  const began = performance.now();
  const lasts = 1000 + Math.min(2000, Math.abs(target - from) * 60);
  let before = began;
  const step = (t) => {
    const p = Math.min(1, Math.max(0, (t - began) / lasts));
    const dt = Math.max(0, Math.min(50, t - before)) / 1000;
    before = t;
    front = from + (target - from) * (1 - (1 - p) ** 3);
    if (p < 0.8 && target > from) {
      const [sx, sy] = foot(Math.min(YEARS - 1, Math.floor(front)));
      for (let n = 0; n < 2; n++) sparks.push({ x: sx, y: sy - grid.long * (0.4 + Math.random() * 0.6), vx: (Math.random() - 0.6) * 40, vy: -30 - Math.random() * 70, size: 1 + Math.random() * 2, life: 1 });
    }
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.9; }
    sparks = sparks.filter((s) => s.life > 0);
    raise(dt);
    paint();
    if (p < 1 || sparks.length || moving()) frame = requestAnimationFrame(step); else frame = 0;
  };
  frame = requestAnimationFrame(step);
}

const moving = () => lift.some((v, i) => Math.abs(v - (i === pointed ? 1 : 0)) > 0.01);
function raise(dt) {
  for (let i = 0; i < YEARS; i++) lift[i] += ((i === pointed ? 1 : 0) - lift[i]) * Math.min(1, dt * 14);
}
function point(i) {
  if (i === pointed) return;
  pointed = i;
  describe();
  if (still.matches) { raise(1); paint(); return; }
  if (frame) return;
  let before = performance.now();
  const step = (t) => {
    raise(Math.max(0, Math.min(50, t - before)) / 1000);
    before = t;
    paint();
    frame = moving() ? requestAnimationFrame(step) : 0;
  };
  frame = requestAnimationFrame(step);
}

const monthOf = (d) => d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

function describe() {
  const now = new Date();
  if (problem) { says.textContent = problem; return; }
  if (pointed >= 0) {
    if (!dob) { says.textContent = `This match is age ${pointed}. Type your birthday to see your own years.`; return; }
    const age = fullYears(dob, now);
    const from = addYears(dob, pointed);
    says.textContent = pointed === age ? `This year. ${Math.floor((now - from) / 6048e5)} of its 52 weeks have burnt.`
      : `${pointed ? `Age ${pointed}` : 'Your first year'}: ${monthOf(from)} to ${monthOf(addYears(dob, pointed + 1))}.`;
    return;
  }
  if (!dob) says.textContent = 'Each match is a year. Type your birthday to see yours.';
  else if (fullYears(dob, now) >= YEARS) says.textContent = `You are past the ${YEARS} years drawn here. Ashes works out a later estimate for you.`;
  else says.textContent = `${number(weekOf(dob, now).index)} weeks lived. Each match is a year, up to ${YEARS}.`;
}

function born({ date, problem: wrong = '' }) {
  problem = wrong;
  if (problem || (!date && !dob) || (date && +date === +dob)) { describe(); return; }
  dob = date || null;
  if (!dob) {
    target = EXAMPLE;
    title.textContent = opening;
  } else {
    const now = new Date();
    const age = fullYears(dob, now);
    const from = addYears(dob, age);
    target = Math.min(YEARS - 0.01, age + (now - from) / (addYears(dob, age + 1) - from));
    const here = weekOf(dob, now).index;
    title.textContent = TOTAL > here ? `You have about ${number(TOTAL - here)} weeks left.` : 'Every week from here is extra.';
  }
  describe();
  burn();
}

canvas.addEventListener('pointermove', (e) => {
  const y = e.offsetY - ABOVE;
  const i = Math.floor(y / grid.y) * grid.across + Math.floor(e.offsetX / grid.x);
  point(y >= 0 && y < grid.height && i >= 0 && i < YEARS ? i : -1);
});
canvas.addEventListener('pointerleave', () => point(-1));
document.addEventListener('ashes:theme', () => { measure(); paint(); });
new ResizeObserver(() => {
  if (box.clientWidth === grid?.w && box.clientHeight === grid?.height) return;
  measure();
  paint();
}).observe(box);

const matches = new Image();
const STRAIGHT = Array.from({ length: 200 }, (_, i) => i + 1000).find((i) => Math.floor(hash(i + 40) * KINDS) === 0);
measure();
describe();
birthday(document.querySelector('.born'), born);
matches.onload = burn;
matches.src = '/assets/brand/match-years.webp';

// ---- One tab, going deeper: on wide screens the pictures share a stage ----

const layers = document.querySelector('.layers');
const steps = [...layers.querySelectorAll('.layer')];
const stage = document.createElement('div');
stage.className = 'stage';
stage.setAttribute('aria-hidden', 'true');
const shots = steps.map((s) => Object.assign(s.querySelector('.shot').cloneNode(), { alt: '' }));
shots[0].classList.add('up');
stage.append(...shots);
layers.append(stage);
layers.classList.add('staged');
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const at = steps.indexOf(e.target);
    steps.forEach((s, i) => s.classList.toggle('on', i === at));
    shots.forEach((s, i) => s.classList.toggle('up', i <= at));
  }
}, { rootMargin: '-45% 0px -45% 0px' });
steps.forEach((s) => seen.observe(s));

// ---- New Year 2027. Add ?newyear to the address to preview it. ----

const today = new Date();
const festive = (today >= new Date(2027, 0, 1) && today < new Date(2027, 3, 1)) || new URLSearchParams(location.search).has('newyear');
if (festive) for (const el of document.querySelectorAll('[data-newyear]')) el.textContent = el.dataset.newyear;
