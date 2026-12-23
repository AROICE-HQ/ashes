// "How many years are left at your age?" The published average for an age, a
// place and a sex, with one match for each year. Nothing typed here is stored
// or sent.

import { COUNTRIES } from './shared/countries.js';
import { birthExpectancy, estimate, remainingYears } from './shared/model.js';
import { matchRow } from './match-row.js';

const YOUNGEST = 5;
const OLDEST = 100; // where the published figures begin and end
const form = document.querySelector('.asks');
const { age: ageBox, place, sex } = form.elements;
const years = document.getElementById('left-years');
const says = document.getElementById('left-says');
const count = document.getElementById('left-count');
const matches = matchRow(document.querySelector('.life'));
const number = (n) => n.toLocaleString('en-US');

place.append(...COUNTRIES.map(([code, name]) => new Option(name, code)));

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
  count.textContent = `Each match is a year. ${age} have burnt, and the next one is alight.`;
  matches.label(`${age + whole} matches, one for each year. ${age} have burnt to ash, one is alight and ${whole - 1} are whole.`);
  matches.show(age + whole, age + 0.4, { from: Math.min(age, Math.max(0, age - 12)) });
}

form.addEventListener('input', answer);
form.addEventListener('submit', (e) => e.preventDefault());
answer();
