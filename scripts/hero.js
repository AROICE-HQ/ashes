// The opening. About four thousand weeks, one stick each. The ones already
// lived are ash, and this week is the ember. A birth date typed here is used
// to draw this picture and nothing else. It is never stored or sent.

import { birthday } from './birthday.js';
import { fullYears, weekOf, weekRange } from './shared/time.js';

const YEARS = 80;
const TOTAL = YEARS * 52;
const EXAMPLE = 30;
const ABOVE = 72; // room around the field for the glow and the sparks
const BELOW = 72;
const box = document.querySelector('.life');
const canvas = box.querySelector('canvas');
const ctx = canvas.getContext('2d');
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
let front = 0; // how far the fire has reached, in weeks
let target = EXAMPLE * 52;
let dob = null;
let problem = '';
let pointed = -1;
let sparks = [];
let frame = 0;

function measure() {
  const css = getComputedStyle(document.documentElement);
  const rgb = (n) => css.getPropertyValue(n).trim();
  color = { ash: rgb('--ash-rgb'), whole: rgb('--whole-rgb'), ember: rgb('--ember-rgb'), hot: rgb('--hot-rgb') };

  // Wide: a column is half a year. Narrow: a row is a year.
  const tall = narrow.matches;
  const w = box.clientWidth;
  box.style.height = tall ? `${Math.round((w / 52) * 0.95 * YEARS)}px` : '';
  const height = box.clientHeight;
  const across = tall ? 52 : YEARS * 2;
  const down = tall ? YEARS : 26;
  grid = { tall, w, height, x: w / across, y: height / down };
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round((height + ABOVE + BELOW) * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, ABOVE * ratio);

  ages.hidden = tall;
  if (!ages.children.length) {
    ages.append(...Array.from({ length: 8 }, (_, i) => Object.assign(document.createElement('span'), { textContent: i ? i * 10 : 'Born' })));
  }
  [...ages.children].forEach((el, i) => { el.style.left = `${(i * 10 / YEARS) * 100}%`; });
}

const spot = (i) => (grid.tall
  ? [(i % 52) * grid.x, Math.floor(i / 52) * grid.y]
  : [Math.floor(i / 26) * grid.x, (i % 26) * grid.y]);

function paint() {
  const { x: gx, y: gy, w, height } = grid;
  const sw = Math.max(1.4, gx * (grid.tall ? 0.6 : 0.4));
  const sh = gy * (grid.tall ? 0.6 : 0.68);
  const now = Math.min(TOTAL - 1, Math.floor(front));
  const reach = Math.abs(target - front) > 1 ? 170 : 46;
  ctx.clearRect(0, -ABOVE, w, height + ABOVE + BELOW);

  for (let i = 0; i < TOTAL; i++) {
    const [px, py] = spot(i);
    const r = hash(i);
    if (i < now) {
      const heat = Math.max(0, 1 - (now - i) / reach) ** 2;
      const left = 0.12 + r * 0.26 + heat * 0.5; // how much of the stick remains
      const fall = (1 - heat) * (sh * (1 - left));
      ctx.fillStyle = heat > 0.03 ? `rgba(${color.hot},${0.25 + heat * 0.75})` : `rgba(${color.ash},${0.22 + hash(i + 9) * 0.4})`;
      ctx.fillRect(px + (gx - sw) / 2 + (hash(i + 3) - 0.5) * gx * 0.4 * (1 - heat), py + (gy - sh) / 2 + fall, sw, sh * left);
    } else {
      ctx.fillStyle = `rgba(${color.whole},${0.6 + r * 0.25})`;
      ctx.fillRect(px + (gx - sw) / 2, py + (gy - sh) / 2, sw, sh);
    }
  }

  const [ex, ey] = spot(now);
  const cx = ex + gx / 2;
  const cy = ey + gy / 2;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70);
  glow.addColorStop(0, `rgba(${color.hot},.6)`);
  glow.addColorStop(1, `rgba(${color.hot},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 70, cy - 70, 140, 140);
  ctx.fillStyle = `rgb(${color.ember})`;
  ctx.fillRect(cx - sw * 0.9, ey + (gy - sh) / 2 - 1, sw * 1.8, sh + 2);

  for (const s of sparks) {
    ctx.fillStyle = `rgba(${s.life > 0.5 ? color.ember : color.hot},${s.life})`;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  if (pointed >= 0) {
    const [hx, hy] = spot(pointed);
    ctx.strokeStyle = `rgb(${color.ember})`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hx + (gx - sw) / 2 - 3, hy + (gy - sh) / 2 - 3, sw + 6, sh + 6);
  }
}

/** Burn (or, for someone younger, unburn) to the target week. */
function burn() {
  cancelAnimationFrame(frame);
  if (still.matches) { front = target; sparks = []; paint(); return; }
  const from = front;
  const began = performance.now();
  const lasts = 900 + Math.min(1700, Math.abs(target - from));
  let before = began;
  const step = (t) => {
    const p = Math.min(1, Math.max(0, (t - began) / lasts));
    const dt = Math.max(0, Math.min(50, t - before)) / 1000;
    before = t;
    front = from + (target - from) * (1 - (1 - p) ** 3);
    if (p < 0.9 && target > from) {
      for (let n = 0; n < 2; n++) {
        const [sx, sy] = spot(Math.max(0, Math.floor(front) - Math.floor(Math.random() * 26)));
        sparks.push({ x: sx, y: sy, vx: (Math.random() - 0.2) * 34, vy: -30 - Math.random() * 70, size: 1 + Math.random() * 2, life: 1 });
      }
    }
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.9; }
    sparks = sparks.filter((s) => s.life > 0);
    paint();
    if (p < 1 || sparks.length) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function describe() {
  const now = new Date();
  if (problem) { says.textContent = problem; return; }
  if (pointed >= 0) {
    const age = Math.floor(pointed / 52);
    if (!dob) { says.textContent = `Here they are ${age}. Type your birthday to see your own weeks.`; return; }
    const here = weekOf(dob, now).index;
    const when = weekRange(dob, pointed).start.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    says.textContent = pointed === here ? 'This week. The one you can still do something with.'
      : `The week of ${when}. You ${pointed < here ? 'were' : 'would be'} ${age}.`;
    return;
  }
  if (!dob) says.textContent = `Type your birthday to see your own weeks. This is someone who is ${EXAMPLE}.`;
  else if (fullYears(dob, now) >= YEARS) says.textContent = `You are past the ${YEARS} years drawn here. Ashes works out a later estimate for you.`;
  else says.textContent = `${number(weekOf(dob, now).index)} weeks lived. This counts to ${YEARS}. Ashes can work out yours.`;
}

function born({ date, problem: wrong = '' }) {
  problem = wrong;
  if (problem || (!date && !dob) || (date && +date === +dob)) { describe(); return; }
  dob = date || null;
  if (!dob) {
    target = EXAMPLE * 52;
    title.textContent = opening;
    describe();
    burn();
    return;
  }
  const here = weekOf(dob, new Date()).index;
  target = Math.min(TOTAL - 1, here);
  title.textContent = TOTAL > here ? `You have about ${number(TOTAL - here)} weeks left.` : 'Every week from here is extra.';
  describe();
  burn();
}

canvas.addEventListener('pointermove', (e) => {
  const y = e.offsetY - ABOVE;
  const i = grid.tall
    ? Math.floor(y / grid.y) * 52 + Math.floor(e.offsetX / grid.x)
    : Math.floor(e.offsetX / grid.x) * 26 + Math.floor(y / grid.y);
  pointed = y >= 0 && y < grid.height && i >= 0 && i < TOTAL ? i : -1;
  describe();
  paint();
});
canvas.addEventListener('pointerleave', () => { pointed = -1; describe(); paint(); });
document.addEventListener('ashes:theme', () => { measure(); paint(); });
new ResizeObserver(() => {
  if (box.clientWidth === grid?.w && box.clientHeight === grid?.height) return;
  measure();
  paint();
}).observe(box);

measure();
describe();
burn();
birthday(document.querySelector('.born'), born);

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
