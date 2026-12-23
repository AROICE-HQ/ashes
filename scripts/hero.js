// The opening. Eighty matches, one for each year. The years already lived are
// ash, and this year's match has burnt down as far as the year has gone. A
// birth date typed here is used to draw this picture and nothing else. It is
// never stored or sent.

import { birthday } from './shared/birthday.js';
import { THICK, CELL, colours, drawMatches, fire, fit, matchAt } from './shared/match-field.js';
import { addYears, fullYears, weekOf } from './shared/time.js';

const YEARS = 80;
const TOTAL = YEARS * 52;
const EXAMPLE = 30.4;
const box = document.querySelector('.life');
const canvas = box.querySelector('canvas');
const flame = box.querySelector('.flame');
const ages = document.querySelector('.life-ages');
const says = document.getElementById('life-says');
const title = document.getElementById('hero-title');
const opening = title.textContent;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');
const image = new Image();

const number = (n) => n.toLocaleString('en-US');

let grid;
let ctx;
let color;
let target = EXAMPLE;
let dob = null;
let problem = '';

function measure() {
  color = colours();
  // Wide: one row. Narrow: two rows of forty, so a whole life fits on a phone's screen.
  const rows = narrow.matches ? 2 : 1;
  const across = YEARS / rows;
  const w = box.clientWidth;
  const x = w / across;
  const head = x * 0.76;
  const tall = head * (CELL[1] / THICK); // the true proportions of a match
  const short = Math.max(tall * 1.05, Math.min(tall * 1.6, 170));
  box.style.height = rows > 1 ? `${Math.round((short + 50) * rows)}px` : '';
  const height = box.clientHeight;
  const y = height / rows;
  // Wide screens can take a longer match, as long as it still looks like one.
  const long = rows > 1 ? short : Math.min(tall * 1.85, Math.max(tall, height * 0.72));
  grid = { years: YEARS, rows, across, w, height, x, y, long, scale: head / THICK, base: rows > 1 ? 26 : 10 };
  ctx = fit(canvas, grid);
  flame.style.height = `${Math.round(Math.min(130, long * 0.46))}px`;

  ages.hidden = rows > 1;
  if (!ages.children.length) {
    ages.append(...Array.from({ length: 8 }, (_, i) => Object.assign(document.createElement('span'), { textContent: i ? i * 10 : 'Born' })));
  }
  [...ages.children].forEach((el, i) => { el.style.left = `${(i * 10 / YEARS) * 100}%`; });
}

const embers = fire({ years: YEARS, grid: () => grid, still: () => still.matches, paint: ({ front, sparks, lift }) => {
  if (!image.naturalWidth) return;
  const [fx, tip] = drawMatches(ctx, { grid, image, color, front, lift, sparks, char: flame.lastElementChild });
  if (grid.rows > 1) {
    ctx.fillStyle = color.soft;
    ctx.font = '13px "Plex Mono", monospace';
    for (let year = 0; year < YEARS; year += 10) ctx.fillText(year || 'Born', (year % grid.across) * grid.x + 5, (Math.floor(year / grid.across) + 1) * grid.y - 6);
  }
  flame.style.transform = `translate(${fx}px, ${tip}px)`;
  flame.hidden = false;
} });

const monthOf = (d) => d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

function describe() {
  const now = new Date();
  if (problem) { says.textContent = problem; return; }
  const { pointed } = embers;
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

function born({ date, unfinished, problem: wrong = '' }) {
  problem = wrong;
  if (problem || unfinished || (!date && !dob) || (date && +date === +dob)) { describe(); return; }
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
  embers.burn(target);
}

const point = (e) => { if (embers.point(matchAt(grid, e.offsetX, e.offsetY))) describe(); };
canvas.addEventListener('pointerdown', point);
canvas.addEventListener('pointermove', point);
// A finger leaves as soon as it lifts, so a tapped match stays up.
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && embers.point(-1)) describe(); });
document.addEventListener('ashes:theme', () => { measure(); embers.show(); });
new ResizeObserver(() => {
  if (box.clientWidth === grid?.w && box.clientHeight === grid?.height) return;
  measure();
  embers.show();
}).observe(box);

measure();
describe();
birthday(document.querySelector('.born'), born);
image.onload = () => embers.burn(target);
image.src = '/assets/brand/match-years.webp';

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
