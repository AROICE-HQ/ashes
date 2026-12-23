// "How many more times will you see them?" The years two people may both be
// here, times how often they meet. Nothing typed here is stored or sent.

import { COUNTRIES } from './shared/countries.js';
import { roughly, visitsLeft } from './shared/model.js';
import { matchRow } from './match-row.js';

const YOUNGEST = 5;
const OLDEST = 100;
const MOST = 120; // matches, before each one stands for several visits
const form = document.querySelector('.blanks');
const { theirs, place, mine, often } = form.elements;
const more = document.getElementById('one-more');
const given = document.getElementById('visits-if');
const total = document.getElementById('visits');
const says = document.getElementById('visits-says');
const count = document.getElementById('visits-count');
const matches = matchRow(document.querySelector('.life'));
const number = (n) => n.toLocaleString('en-US');
const valid = (age) => Number.isInteger(age) && age >= YOUNGEST && age <= OLDEST;

let added = false; // one more visit a year than they make now

place.append(...COUNTRIES.map(([code, name]) => new Option(name, code)));

function answer() {
  const wrong = [theirs, mine].filter((box) => {
    const bad = box.value.trim() !== '' && !valid(Number(box.value));
    box.setAttribute('aria-invalid', bad);
    return bad;
  });
  if (wrong.length) says.textContent = `Type whole ages from ${YOUNGEST} to ${OLDEST}.`;
  if (wrong.length || !theirs.value.trim() || !mine.value.trim()) return;

  const now = Number(often.value);
  more.hidden = now > 24; // past that, one more a year is too small to see
  const extra = !more.hidden && added;
  const each = now + (extra ? 1 : 0);
  const { years, early, late, visits } = visitsLeft({ age: Number(mine.value), theirAge: Number(theirs.value), often: each, country: place.value });
  const shown = roughly(visits);
  const [few, many] = [Math.max(1, roughly(early * each)), Math.max(1, roughly(late * each))];
  const before = roughly(Math.max(1, Math.round(years * now)));
  const long = Math.max(1, Math.round(years));

  more.textContent = added ? 'Take that visit away again' : 'Add one more visit a year';
  given.textContent = extra ? 'if you meet once more each year' : 'if you keep meeting this often';
  total.textContent = `${number(shown)} more ${shown === 1 ? 'time' : 'times'}`;
  says.textContent = (extra ? `One more visit a year takes it from about ${number(before)} to about ${number(shown)}. ` : '')
    + `On average, two people of your ages both live about ${long} more ${long === 1 ? 'year' : 'years'}. `
    + (few === many ? '' : `For about half of them, it comes to somewhere between ${number(few)} and ${number(many)} visits.`);

  const unit = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => many / n <= MOST);
  const sure = Math.max(1, Math.round(shown / unit));
  const all = Math.max(sure, Math.round(many / unit));
  const match = unit === 1 ? 'Each match is a visit, and the one alight is the next.' : `Each match is ${unit} visits, and the one alight holds the next.`;
  count.textContent = all > sure ? `${match} About one pair in four lives long enough for the faint ones too.` : match;
  matches.label(`${sure} matches, ${unit === 1 ? 'one for each visit' : `each for ${unit} visits`}. The first is alight.${all > sure ? ` ${all - sure} more are faint, because they are less likely.` : ''}`);
  matches.show(all, 0.4, { from: 0, sure });
}

form.addEventListener('input', answer);
form.addEventListener('submit', (e) => e.preventDefault());
more.addEventListener('click', () => { added = !added; answer(); });
answer();
