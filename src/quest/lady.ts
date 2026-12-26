import { overlap } from '../sim/fighter';
import { ground } from './land';
import { deed, enter, harm, heroBox, warn } from './fray';
import type { Foe, Quest } from './types';

/**
 * Lady Midday. She holds the sun at its highest so that the last frost cannot come down on the field, and she burns whoever walks under it.
 * She asks before she strikes the last time, and she has a shadow. Nobody else out there has one.
 */

export const REAP = 24,
  /** ticks between the sun standing still and its burning, and how long it burns */ GLARE = 86,
  BURN = 104,
  ASK = 780;
const WAIT = [74, 60, 48],
  HIGH = 4100;
/** What she does one after another, in each of her three tempers. */
const PLANS = [
  ['reap', 'whirl', 'reap', 'rise'],
  ['whirl', 'reap', 'reap', 'rise'],
  ['split', 'reap', 'whirl', 'rise'],
] as const;
export const temper = (e: Foe) => (e.hp * 100 > e.max * 66 ? 0 : e.hp * 100 > e.max * 33 ? 1 : 2);

const way = (q: Quest, e: Foe) => (q.w.f[0].x >= e.x ? 1 : -1) as 1 | -1;
const say = (q: Quest, e: Foe, what: Extract<(typeof q.events)[number], { type: 'lady' }>['what'], n = 0) =>
  q.events.push({ type: 'lady', what, x: e.x, y: e.y + 1200, n });
/** Is the hero out of the sun? */
export const shaded = (q: Quest) => {
  const { x } = q.w.f[0];
  return q.level.noons.some((n) => x >= n.x && x <= n.x + n.w && n.shade.some(([a, b]) => x > a && x < b));
};
/** The sun, as long as it burns. */
export function scorch(q: Quest, t: number) {
  if (t % 12 === 0 && !shaded(q)) harm(q, { damage: 30, dir: 1, burn: true });
}
const glide = (e: Foe, tx: number, ty: number, slow: number, most: number) => {
  e.vx = Math.max(-most, Math.min(most, Math.trunc((tx - e.x) / slow)));
  e.vy = Math.max(-most, Math.min(most, Math.trunc((ty - e.y) / slow)));
  e.x += e.vx;
  e.y += e.vy;
};
const inField = (q: Quest, x: number) => Math.max(q.level.field[0] + 500, Math.min(q.level.field[1] - 500, x));

/** One of the two who are not there: they do as she does and cast nothing on the ground. */
function mirage(q: Quest, e: Foe) {
  const h = ground(q.level, e.x);
  if (e.state === 'drift') {
    e.face = way(q, e);
    glide(e, inField(q, e.home), h + 420, 14, 120);
    if (e.t >= 70 + e.n * 34) {
      enter(e, 'aim');
      warn(q, e);
    }
  } else if (e.state === 'aim') {
    e.y = h;
    if (e.t >= 32) {
      enter(e, 'reap');
      deed(q, e);
    }
  } else if (e.state === 'reap') {
    sickle(q, e);
    if (e.t >= REAP) {
      e.home = inField(q, q.w.f[0].x + (e.n % 2 ? 2800 : -2800));
      enter(e, 'drift');
    }
  } else enter(e, 'drift');
}
/** Low over the ground from one end to the other: only a jump carries over it. */
function sickle(q: Quest, e: Foe) {
  e.x = inField(q, e.x + e.face * 250);
  e.y = ground(q.level, e.x);
  if (
    overlap([e.x - 900, e.y, e.x + 900, e.y + 880], heroBox(q)) &&
    harm(q, { damage: 104, dir: e.face, heavy: true }) === 'parry' &&
    !e.stray
  ) {
    enter(e, 'rest');
    e.n = 0;
  }
}
export function lady(q: Quest, e: Foe) {
  if (e.stray) return mirage(q, e);
  const f = q.w.f[0],
    h = ground(q.level, e.x),
    mood = temper(e);
  if (e.hp <= 0 && e.state !== 'kneel') {
    enter(e, 'kneel');
    q.riddle = null;
    q.hazards = [];
    q.foes = q.foes.filter((o) => o === e);
    say(q, e, 'kneel');
  }
  switch (e.state) {
    case 'sleep':
      if (!q.locked) return;
      enter(e, 'wake');
      say(q, e, 'rise');
      return;
    case 'wake':
      e.face = way(q, e);
      glide(e, e.home, h + 500, 20, 60);
      if (e.t >= 90) enter(e, 'drift');
      return;
    case 'drift': {
      e.face = way(q, e);
      const side = e.x >= f.x ? 1 : -1;
      // cornered by the edge of the field she crosses over
      const tx = f.x + side * 3000,
        safe = inField(q, tx);
      glide(e, Math.abs(safe - tx) > 1500 ? inField(q, f.x - side * 3000) : safe, h + 440 + Math.trunc(90 * Math.sin(e.t * 0.09)), 16, 105);
      if (e.t < WAIT[mood]) return;
      // The first time she grows tired of him she asks.
      if (mood > 0 && !q.done.has(`asked${mood}`)) {
        q.done.add(`asked${mood}`);
        enter(e, 'ask');
        const [a, b] = q.level.field,
          m = (a + b) >> 1,
          k = (b - a) / 3.4;
        q.riddle = { x: [Math.trunc(m - k), m, Math.trunc(m + k)], right: mood === 1 ? 0 : 2, n: mood - 1, t: 0 };
        say(q, e, 'ask', mood - 1);
        return;
      }
      const next = PLANS[mood][e.n++ % 4];
      if (next === 'reap') {
        enter(e, 'aim');
        warn(q, e);
      } else if (next === 'whirl') {
        enter(e, 'whirl');
        warn(q, e);
      } else if (next === 'rise') {
        enter(e, 'rise');
        q.events.push({ type: 'noon', what: 'warn' });
      } else {
        enter(e, 'split');
        say(q, e, 'split');
      }
      return;
    }
    case 'aim':
      glide(e, e.x, h, 6, 90);
      if (e.t >= 34 - mood * 4) {
        e.face = way(q, e);
        enter(e, 'reap');
        deed(q, e);
      }
      return;
    case 'reap':
      sickle(q, e);
      if (e.state === 'reap' && e.t >= REAP) enter(e, 'rest');
      return;
    case 'rest':
      e.y = h;
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.t >= (e.home < 0 ? 128 : 50)) {
        e.home = Math.abs(e.home);
        enter(e, 'drift');
      }
      return;
    case 'whirl':
      e.face = way(q, e);
      if (e.t > 24 && e.t % 24 === 0 && e.t <= 48 + mood * 24) {
        deed(q, e);
        q.hazards.push({ kind: 'whirl', x: e.x + e.face * 800, y: h, vx: e.face * (84 + mood * 10), t: 0, life: 120 });
      }
      if (e.t >= 92 + mood * 24) enter(e, 'drift');
      return;
    case 'rise':
      glide(e, inField(q, (q.level.field[0] + q.level.field[1]) >> 1), h + HIGH, 18, 110);
      if (e.t >= GLARE) {
        enter(e, 'blaze');
        q.events.push({ type: 'noon', what: 'burn' });
      }
      return;
    case 'blaze':
      scorch(q, e.t);
      if (e.t >= BURN) {
        enter(e, 'sink');
        q.events.push({ type: 'noon', what: 'over' });
      }
      return;
    case 'sink':
      glide(e, e.x, h, 9, 150);
      if (e.t >= 34) {
        // even she cannot hold the sun for long
        e.home = -Math.abs(e.home);
        enter(e, 'rest');
      }
      return;
    case 'split':
      if (e.t === 30) {
        const at = [f.x - 3000, f.x + 3000, f.x + (e.x > f.x ? -5200 : 5200)].map((x) => inField(q, x)),
          mine = (q.seed + e.n) % 3;
        [e.x, at[mine]] = [at[mine], e.x];
        at.forEach((x, i) => {
          if (i === mine) return;
          q.foes.push({
            id: q.next++,
            kind: 'lady',
            x,
            y: h + 420,
            vx: 0,
            vy: 0,
            face: 1,
            hp: 1,
            max: 1,
            state: 'drift',
            t: 0,
            n: i,
            home: x,
            hurt: 0,
            loot: 0,
            stray: true,
          });
        });
      }
      e.face = way(q, e);
      e.y = h + 420;
      if (e.t >= 210) {
        for (const o of q.foes) if (o.stray && o.kind === 'lady' && o.state !== 'dead') enter(o, 'dead');
        say(q, e, 'one');
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'ask': {
      const r = q.riddle!;
      glide(e, inField(q, (q.level.field[0] + q.level.field[1]) >> 1), h + 2700, 20, 90);
      e.face = way(q, e);
      if (++r.t >= ASK) answer(q, e, false);
      return;
    }
    case 'kneel':
      // she steps back from him, so that they can look at one another
      glide(e, inField(q, q.w.f[0].x - way(q, e) * 1900), h, 14, 80);
      e.face = way(q, e);
      return;
  }
}
/** The hero has struck one of the three sheaves, or let the time run out. */
export function answer(q: Quest, e: Foe, right: boolean) {
  q.riddle = null;
  say(q, e, right ? 'right' : 'wrong');
  if (right) {
    e.home = -Math.abs(e.home);
    enter(e, 'sink');
  } else {
    enter(e, 'rise');
    e.t = GLARE - 44;
    q.events.push({ type: 'noon', what: 'warn' });
  }
}
/** Which of the three answers this blow has reached, or -1. */
export const chosen = (q: Quest, box: readonly number[] | null) =>
  q.riddle && q.riddle.t > 40 && box ? q.riddle.x.findIndex((x) => box[0] < x + 420 && box[2] > x - 420) : -1;
