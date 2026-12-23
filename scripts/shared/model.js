// The life estimate. Pure functions, unit tested.
//
// 1. Start from the years people of this age and sex have left in a country.
// 2. Set a Gompertz curve to give exactly that: adult risk of death roughly
//    doubles every seven years. That is a survival curve, not just one number.
// 3. Each answer multiplies that risk up or down (a hazard ratio).
//
// FACTORS is the single source for both the questions on screen and the
// maths behind them, so the two can never drift apart.

import { COUNTRIES, WORLD } from './countries.js';
import { AGES, REMAINING, WORLD as EVERYONE } from './life-tables.js';

const B = 0.1; // Gompertz slope: risk doubles every ln(2)/0.1 = 6.9 years
const OVERLAP = 0.75; // answers overlap (active people also sleep better)
const MAX_GAIN = 12;
const MAX_LOSS = 20;

/** Goes up when the figures improve, so people with a saved estimate are offered the new one. */
export const FIGURES = 1;

export const FACTORS = [
  { id: 'smoking', topic: 'Smoking', group: 'Habits', ask: 'Do you smoke?', options: [
    ['never', 'Never have', 0.88], ['former', 'I quit', 1.2], ['light', 'Now and then', 1.8], ['current', 'Every day', 2.6]] },
  { id: 'activity', topic: 'Exercise', group: 'Habits', ask: 'How often do you exercise?', options: [
    ['sedentary', 'Hardly ever', 1.25], ['light', 'Once or twice a week', 1], ['moderate', 'Three or four times', 0.86], ['active', 'Most days', 0.78]] },
  { id: 'alcohol', topic: 'Drinking', group: 'Habits', ask: 'How much do you drink?', options: [
    ['never', 'I don’t', 1], ['light', 'Up to 7 drinks a week', 1], ['regular', '8 to 14 a week', 1.04], ['heavy', 'More than 14 a week', 1.2]] },
  { id: 'diet', topic: 'Food', group: 'Habits', ask: 'How do you eat?', options: [
    ['poor', 'Mostly processed food', 1.12], ['average', 'A mix', 1], ['good', 'Mostly whole food', 0.93], ['excellent', 'Plants, fish, nuts, little processed', 0.87]] },
  { id: 'sleep', topic: 'Sleep', group: 'Habits', ask: 'How long do you sleep?', options: [
    ['short', 'Under 6 hours', 1.08], ['fair', '6 to 7 hours', 1.02], ['good', '7 to 9 hours', 0.96], ['long', 'Over 9 hours', 1.2]] },
  { id: 'pressure', topic: 'Blood pressure', group: 'Health', ask: 'How is your blood pressure?', options: [
    ['unknown', 'Not sure', 1], ['normal', 'Normal', 0.9], ['treated', 'High, treated', 1.05], ['high', 'High, untreated', 1.26]] },
  { id: 'diabetes', topic: 'Diabetes', group: 'Health', ask: 'Do you have diabetes?', options: [
    ['no', 'No', 0.96], ['yes', 'Yes', 1.73]] },
  { id: 'family', topic: 'Family', group: 'Health', ask: 'Did a parent or grandparent live past 90?', options: [
    ['unknown', 'Not sure', 1], ['no', 'No', 1.03], ['yes', 'Yes', 0.9]] },
  { id: 'social', topic: 'Company', group: 'People', ask: 'How often do you see people you care about?', options: [
    ['isolated', 'Rarely', 1.25], ['some', 'Now and then', 1.05], ['often', 'Every week', 0.95], ['daily', 'Most days', 0.93]] },
  { id: 'purpose', topic: 'Purpose', group: 'People', ask: 'Do your days feel worthwhile?', options: [
    ['rarely', 'Rarely', 1.08], ['sometimes', 'Sometimes', 1], ['mostly', 'Mostly', 0.9]] },
  { id: 'stress', topic: 'Stress', group: 'People', ask: 'How stressed are you, most weeks?', options: [
    ['low', 'Not much', 0.97], ['moderate', 'It’s manageable', 1], ['high', 'A lot', 1.12]] },
];

const BMI_BANDS = [[18.5, 1.42], [25, 0.94], [30, 1.06], [35, 1.36], [40, 1.82], [Infinity, 2.6]];

export function bmiOf(profile) {
  const { height, weight } = profile;
  if (!(height >= 100 && height <= 250 && weight >= 25 && weight <= 350)) return null;
  return weight / (height / 100) ** 2;
}

export function birthExpectancy(country, sex) {
  const row = COUNTRIES.find((c) => c[0] === country);
  const [male, female] = row ? [row[2], row[3]] : WORLD;
  if (sex === 'male') return male;
  if (sex === 'female') return female;
  return (male + female) / 2;
}

/** Published years left, on average, for people who have reached `age`. Life
 *  expectancy at birth can't say this: it counts everyone who died young. */
export function remainingYears(country, sex, age) {
  const [male, female] = REMAINING[country] || EVERYONE;
  const [ma, fe] = [[birthExpectancy(country, 'male'), ...male], [birthExpectancy(country, 'female'), ...female]];
  const table = sex === 'male' ? ma : sex === 'female' ? fe : ma.map((v, i) => (v + fe[i]) / 2);
  const ages = [0, ...AGES];
  const i = Math.min(ages.length - 2, ages.findLastIndex((a) => a <= age));
  const along = Math.min(1, (age - ages[i]) / (ages[i + 1] - ages[i]));
  return table[i] + (table[i + 1] - table[i]) * along;
}

/** Chance of living from age x to age y when the riskiest age is `mode`. */
const survive = (x, y, mode) => Math.exp(Math.exp(B * (x - mode)) - Math.exp(B * (y - mode)));

function yearsLeft(x, mode) {
  let sum = 0;
  const step = 0.25;
  for (let y = x; y < 125; y += step) sum += survive(x, y + step / 2, mode) * step;
  return sum;
}

function solve(fn, target, lo, hi) {
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (fn(mid) < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * @param {{sex?:string,country?:string,height?:number,weight?:number}} profile
 * @param {number} age age today, in years
 * @returns lifespan in years, the range half of similar people fall in, and
 *          how many years each answer moved the estimate.
 */
export function estimate(profile = {}, age = 0) {
  const x = Math.min(Math.max(age, 0), 110);
  const birth = birthExpectancy(profile.country, profile.sex);
  // The curve is set so that, before any answers, it gives the published figure for this age.
  const known = Math.min(x, AGES.at(-1));
  const baseMode = solve((m) => yearsLeft(known, m), remainingYears(profile.country, profile.sex, known), 20, 120);

  const answers = [];
  for (const factor of FACTORS) {
    const option = factor.options.find((o) => o[0] === profile[factor.id]);
    if (option) answers.push({ id: factor.id, label: factor.topic, answer: option[1], ratio: option[2] });
  }
  const bmi = bmiOf(profile);
  if (bmi) {
    answers.push({
      id: 'bmi', label: 'Build', answer: `BMI ${bmi.toFixed(1)}`,
      ratio: BMI_BANDS.find(([max]) => bmi < max)[1],
    });
  }

  const shift = (logRisk) => Math.max(-MAX_LOSS, Math.min(MAX_GAIN, (-logRisk / B) * OVERLAP));
  const total = answers.reduce((sum, a) => sum + Math.log(a.ratio), 0);
  const mode = baseMode + shift(total);
  const lifespan = x + yearsLeft(x, mode);
  const ageWhen = (share) => solve((y) => 1 - survive(x, y, mode), 1 - share, x, 125);

  return {
    birth: round1(birth),
    base: round1(x + yearsLeft(x, baseMode)),
    lifespan: round1(lifespan),
    early: Math.round(ageWhen(0.75)),
    late: Math.round(ageWhen(0.25)),
    // What each answer is worth on its own: the estimate with it, minus
    // the estimate if that one question had been left blank.
    effects: answers.map((a) => ({
      ...a,
      years: round1(lifespan - (x + yearsLeft(x, baseMode + shift(total - Math.log(a.ratio))))),
    })),
  };
}

/** Rounded, because nobody can know this to the visit. */
export const roughly = (n) => (n < 20 ? Math.round(n) : n < 200 ? Math.round(n / 5) * 5 : n < 2000 ? Math.round(n / 50) * 50 : Math.round(n / 500) * 500);

/** Roughly how many more times two people may meet, if they keep meeting
 *  `often` times a year. Either of them could be the first to die, so this
 *  follows the chance that both are still alive. For two people of about the
 *  same age that is several years less than either one has alone.
 *  Half of pairs like them get between `early` and `late` years. */
export function visitsLeft({ age, lifespan = 0, theirAge, often, country }) {
  const curve = (x, total) => {
    const left = (total > x ? total : estimate({ country }, x).lifespan) - x;
    const mode = solve((m) => yearsLeft(x, m), left, 20, 140);
    return (t) => survive(x, x + t, mode);
  };
  const mine = curve(age, lifespan);
  const theirs = curve(theirAge, 0);
  const both = (t) => mine(t) * theirs(t);
  const step = 0.25;
  let years = 0;
  for (let t = step / 2; t < 125; t += step) years += both(t) * step;
  const when = (share) => solve((t) => 1 - both(t), 1 - share, 0, 125);
  return { years, early: when(0.75), late: when(0.25), visits: Math.max(1, Math.round(years * often)) };
}
