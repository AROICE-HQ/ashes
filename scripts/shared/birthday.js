// A date to fill in, DD / MM / YYYY, where each blank is a stick
// lying flat. The next one is lit, and typing a number burns it to ash.
// Underneath are three ordinary text boxes that behave like one: they follow
// the visitor's own order, move on when a part is finished, and take a whole
// pasted date.

import { fullYears, parseDate, toISO } from './time.js';

const SIZE = { day: 2, month: 2, year: 4 };
const MAX = { day: 31, month: 12 };

// Browsers are often set to US English far from America, so the month goes
// first only when the clock is set there too.
function localOrder() {
  const { timeZone = '' } = Intl.DateTimeFormat().resolvedOptions();
  const american = /^(America\/|US\/|Pacific\/(Honolulu|Guam))/.test(timeZone);
  const language = navigator.language === 'en-US' && !american ? 'en-GB' : navigator.language;
  return new Intl.DateTimeFormat(language || undefined, { day: 'numeric', month: 'numeric', year: 'numeric' })
    .formatToParts(new Date()).map((p) => p.type).filter((t) => t in SIZE);
}

/** The three boxes, for a page that has none yet. Starts from an ISO date. */
export function birthdayBoxes(id, value = '', label = 'Date of birth') {
  const [year = '', month = '', day = ''] = (value || '').split('-');
  const group = document.createElement('div');
  group.className = 'born';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  for (const [part, name, letters, start] of [['day', 'Day', 'DD', day], ['month', 'Month', 'MM', month], ['year', 'Year', 'YYYY', year]]) {
    const holder = document.createElement('div');
    holder.className = 'part';
    const input = Object.assign(document.createElement('input'), { id: `${id}-${part}`, placeholder: letters, inputMode: 'numeric', autocomplete: 'off', value: start });
    input.dataset.part = part;
    input.setAttribute('aria-label', name);
    holder.append(input);
    group.append(holder);
  }
  return group;
}

/** Calls back with { date, iso } once it is a real date, { problem } when it can't
 *  be one, { unfinished } while someone is typing, and {} when it is empty.
 *  Takes a birthday unless it is given other limits. */
export function birthday(group, changed, { earliest, latest, early = 'That’s over 120 years ago. Check the year.', late = 'That’s still to come. Check the year.' } = {}) {
  const box = Object.fromEntries([...group.querySelectorAll('input')].map((i) => [i.dataset.part, i]));
  let order = ['day', 'month', 'year'];
  try { const mine = localOrder(); if (mine.length === 3) order = mine; } catch { /* keep day first */ }
  const boxes = order.map((part) => box[part]);
  const slash = () => Object.assign(document.createElement('i'), { textContent: '/', ariaHidden: 'true' });
  group.append(...boxes.flatMap((input, i) => (i ? [slash(), input.parentElement] : [input.parentElement])));

  const sticks = new Map(boxes.map((input) => {
    const row = document.createElement('span');
    row.className = 'sticks';
    row.setAttribute('aria-hidden', 'true');
    row.append(...[...input.placeholder].map((letter) => {
      const stick = document.createElement('b');
      stick.dataset.letter = letter;
      return stick;
    }));
    input.before(row);
    return [input, [...row.children]];
  }));
  group.classList.add('drawn');

  function draw() {
    const here = document.activeElement;
    const empty = boxes.every((i) => !i.value);
    for (const [input, row] of sticks) {
      row.forEach((stick, i) => {
        const digit = input.value[i] || '';
        if (stick.textContent !== digit) stick.textContent = digit;
        stick.classList.toggle('burnt', Boolean(digit));
        stick.classList.toggle('lit', i === input.value.length && (input === here || (empty && input === boxes[0] && !sticks.has(here))));
      });
    }
  }

  const next = (input, by) => boxes[boxes.indexOf(input) + by];
  const go = (input) => { if (input) { input.focus(); input.select(); } };

  // Always waits for both digits. Moving on after a month of 2 would turn
  // 05/20 into nonsense instead of explaining which part goes first.
  const real = (part) => +box[part].value >= 1 && +box[part].value <= MAX[part];
  const finished = ({ value, dataset: { part } }) => value.length === SIZE[part] && (part === 'year' || real(part));

  function result() {
    const day = box.day.value;
    const month = box.month.value;
    const year = box.year.value;
    if (!day && !month && !year) return {};
    if (month.length === 2 && !real('month')) {
      const swapped = +month >= 1 && +month <= MAX.day;
      return { problem: `There’s no month ${month}. ${swapped ? `The ${order.find((p) => p !== 'year')} goes first here.` : 'Check the month.'}`, wrong: ['month'] };
    }
    if (day.length === 2 && !real('day')) return { problem: `There’s no day ${day}. Check the day.`, wrong: ['day'] };
    if (!day || !month || year.length < 4) return { unfinished: true };
    const date = parseDate(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
    const now = new Date();
    if (!date) return { problem: 'That date doesn’t exist. Check the day and month.', wrong: ['day', 'month'] };
    if (date > (latest || now)) return { problem: late, wrong: ['year'] };
    if (earliest ? date < earliest : fullYears(date, now) > 120) return { problem: early, wrong: ['year'] };
    return { date, iso: toISO(date) };
  }

  function tell() {
    const r = result();
    for (const [part, input] of Object.entries(box)) input.setAttribute('aria-invalid', String(Boolean(r.wrong?.includes(part))));
    group.classList.toggle('wrong', Boolean(r.problem));
    draw();
    changed(r);
    return r;
  }

  for (const input of boxes) {
    input.addEventListener('focus', () => { input.select(); draw(); });
    input.addEventListener('blur', () => {
      if (input.dataset.part !== 'year' && input.value.length === 1 && +input.value) { input.value = `0${input.value}`; tell(); } // the 4th is 04
      draw();
    });
    input.addEventListener('click', () => input.select());
    input.addEventListener('input', (e) => {
      input.value = input.value.replace(/\D/g, '').slice(0, SIZE[input.dataset.part]);
      const r = tell();
      if (e.inputType?.startsWith('delete') || document.activeElement !== input || !finished(input)) return;
      if (next(input, 1)) go(next(input, 1));
      else if (r.date && matchMedia('(pointer: coarse)').matches) input.blur(); // put the phone keyboard away
    });
    input.addEventListener('keydown', (e) => {
      const { selectionStart: from, selectionEnd: to, value } = input;
      if (/^[/.\- ]$/.test(e.key)) { e.preventDefault(); if (value && !(from === 0 && to === value.length)) go(next(input, 1)); }
      else if (e.key === 'Backspace' && to === 0 && next(input, -1)) { e.preventDefault(); go(next(input, -1)); }
      else if (e.key === 'ArrowLeft' && from === 0 && next(input, -1)) { e.preventDefault(); go(next(input, -1)); }
      else if (e.key === 'ArrowRight' && to === value.length && next(input, 1)) { e.preventDefault(); go(next(input, 1)); }
    });
    input.addEventListener('paste', (e) => {
      const parts = (e.clipboardData.getData('text').match(/\d+/g) || []);
      if (parts.length !== 3) return;
      e.preventDefault();
      const by = parts[0].length === 4 ? ['year', 'month', 'day'] : order;
      by.forEach((part, i) => { box[part].value = parts[i].slice(0, SIZE[part]); });
      go(boxes[2]);
      tell();
    });
  }
  // The space around the numbers belongs to the field too.
  group.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input')) return;
    e.preventDefault();
    go(boxes.find((i) => !i.value) || boxes[0]);
  });
  // The browser may have kept what was typed before a reload.
  if (boxes.some((i) => i.value)) tell(); else draw();
  return {
    read: result,
    focus: () => go(boxes.find((i) => !i.value) || boxes[0]),
    set: (iso) => { const [year, month, day] = iso.split('-'); box.year.value = year; box.month.value = month; box.day.value = day; tell(); },
  };
}
