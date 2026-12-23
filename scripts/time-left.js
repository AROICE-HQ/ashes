// "How many years are left at your age?" The published average for an age, a
// place and a sex, with one match for each year. Nothing typed here is stored
// or sent.

import { COUNTRIES } from './shared/countries.js';
import { THICK, CELL, colours, drawMatches, fire, fit } from './shared/match-field.js';
import { birthExpectancy, estimate, remainingYears } from './shared/model.js';

const YOUNGEST = 5;
const PAD = 90; // the canvas is this much wider at each side, as in time-left.css
const OLDEST = 100; // where the published figures begin and end
const form = document.querySelector('.asks');
const { age: ageBox, place, sex } = form.elements;
const years = document.getElementById('left-years');
const says = document.getElementById('left-says');
const count = document.getElementById('left-count');
const box = document.querySelector('.life');
const canvas = box.querySelector('canvas');
const flame = box.querySelector('.flame');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const image = new Image();
const number = (n) => n.toLocaleString('en-US');

place.append(...COUNTRIES.map(([code, name]) => new Option(name, code)));

let life = { age: 30, total: 78 };
let grid;
let ctx;
let color;

function measure() {
  color = colours();
  const w = box.clientWidth;
  // Rows of at most sixty when there is room, and thirty on a phone.
  const across = w < 520 ? 30 : 60;
  const rows = Math.ceil(life.total / across);
  const x = w / across;
  const head = x * 0.76;
  const long = Math.min(head * (CELL[1] / THICK) * 1.05, 130);
  const y = long + 34;
  box.style.height = `${Math.round(y * rows)}px`;
  grid = { years: life.total, rows, across, w, height: y * rows, x, y, long, scale: head / THICK, base: 10, pad: PAD };
  ctx = fit(canvas, grid);
  flame.style.height = `${Math.round(Math.min(110, long * 0.5))}px`;
}

const embers = fire({ years: life.total, grid: () => grid, still: () => still.matches, paint: ({ front, sparks, lift }) => {
  if (!image.naturalWidth) return;
  const [fx, tip] = drawMatches(ctx, { grid, image, color, front, lift, sparks, char: flame.lastElementChild });
  flame.style.transform = `translate(${fx}px, ${tip}px)`;
  flame.hidden = false;
} });

function answer() {
  const typed = ageBox.value.trim();
  const age = Number(typed);
  const wrong = typed !== '' && !(Number.isInteger(age) && age >= YOUNGEST && age <= OLDEST);
  ageBox.setAttribute('aria-invalid', wrong);
  if (wrong) says.textContent = `Type a whole age from ${YOUNGEST} to ${OLDEST}. The figures don’t go further than that.`;
  if (wrong || !typed) return;

  const left = remainingYears(place.value, sex.value, age);
  const { early, late } = estimate({ country: place.value, sex: sex.value }, age);
  const sum = birthExpectancy(place.value, sex.value) - age;
  years.textContent = `${left.toFixed(1)} years`;
  says.textContent = `That is about ${number(Math.round((left * 52.1775) / 10) * 10)} weeks, to an age of ${Math.round(age + left)}. `
    + `About half of people that age live to somewhere between ${early} and ${late}. `
    + (sum > 0 ? `Taking your age from life expectancy at birth would have said ${sum.toFixed(1)}.` : 'Taking your age from life expectancy at birth would have said none at all.');

  const whole = Math.max(1, Math.round(left));
  life = { age, total: age + whole };
  count.textContent = `Each match is a year. ${age} have burnt, and the next one is alight.`;
  canvas.setAttribute('aria-label', `${life.total} matches, one for each year. ${age} have burnt to ash, one is alight and ${whole - 1} are whole.`);
  measure();
  embers.resize(life.total);
  embers.burn(age + 0.4, { from: Math.min(age, Math.max(0, age - 12)) });
}

form.addEventListener('input', answer);
form.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('ashes:theme', () => { measure(); embers.show(); });
new ResizeObserver(() => { if (box.clientWidth !== grid.w) { measure(); embers.show(); } }).observe(box);

measure();
image.onload = answer;
image.src = '/assets/brand/match-years.webp';
