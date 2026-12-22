// A birthday is typed, not hunted for in a calendar that opens on today.
// Three boxes that behave like one: they follow the visitor's own order,
// move on when a part is finished, and take a whole pasted date.

import { fullYears, parseDate } from './shared/time.js';

const SIZE = { day: 2, month: 2, year: 4 };
const MAX = { day: 31, month: 12 };

const localOrder = () => new Intl.DateTimeFormat(navigator.language || undefined, { day: 'numeric', month: 'numeric', year: 'numeric' })
  .formatToParts(new Date()).map((p) => p.type).filter((t) => t in SIZE);

/** Calls back with { date } once it is a real date, { problem } when it can't
 *  be one, and {} when it is empty. Says nothing while someone is typing. */
export function birthday(group, changed) {
  const box = Object.fromEntries([...group.querySelectorAll('input')].map((i) => [i.dataset.part, i]));
  let order = ['day', 'month', 'year'];
  try { const mine = localOrder(); if (mine.length === 3) order = mine; } catch { /* keep day first */ }
  const slashes = [...group.querySelectorAll('i')];
  group.append(box[order[0]], slashes[0], box[order[1]], slashes[1], box[order[2]]);
  const boxes = order.map((part) => box[part]);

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
    if (!day || !month || year.length < 4) return null;
    const date = parseDate(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
    const now = new Date();
    if (!date) return { problem: 'That date doesn’t exist. Check the day and month.', wrong: ['day', 'month'] };
    if (date > now) return { problem: 'That’s still to come. Check the year.', wrong: ['year'] };
    if (fullYears(date, now) > 120) return { problem: 'That’s over 120 years ago. Check the year.', wrong: ['year'] };
    return { date };
  }

  function tell() {
    const r = result();
    for (const [part, input] of Object.entries(box)) input.setAttribute('aria-invalid', String(Boolean(r?.wrong?.includes(part))));
    group.classList.toggle('wrong', Boolean(r?.problem));
    if (r) changed(r);
    return r;
  }

  for (const input of boxes) {
    input.addEventListener('focus', () => input.select());
    input.addEventListener('click', () => input.select());
    input.addEventListener('input', (e) => {
      input.value = input.value.replace(/\D/g, '').slice(0, SIZE[input.dataset.part]);
      const r = tell();
      if (e.inputType?.startsWith('delete') || document.activeElement !== input || !finished(input)) return;
      if (next(input, 1)) go(next(input, 1));
      else if (r?.date && matchMedia('(pointer: coarse)').matches) input.blur(); // put the phone keyboard away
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
  if (boxes.some((i) => i.value)) tell();
}
