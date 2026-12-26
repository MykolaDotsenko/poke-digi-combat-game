import { deed, enter, harm, heroBox, warn } from './fray';
import { way } from './gait';
import { ground } from './land';
import type { Foe, Quest, QuestEvent } from './types';

/**
 * The master of the forest. Among tall trees he is as tall as they are, in the grass he is no higher than the grass.
 * He has led the whole forest away from something that came up through its roots, and takes everyone who follows for one of those.
 */

/** Ticks he looks for a while before the forest gives him back. */
export const HIDE = 900;
const WAIT = [82, 66, 54];
const PLANS = [
  ['stomp', 'sweep', 'stomp', 'hide'],
  ['call', 'stomp', 'sweep', 'hide'],
  ['stomp', 'call', 'sweep', 'hide'],
] as const;
export const temper = (e: Foe) => (e.hp * 100 > e.max * 66 ? 0 : e.hp * 100 > e.max * 33 ? 1 : 2);
const say = (q: Quest, e: Foe, what: Extract<QuestEvent, { type: 'leshy' }>['what'], n = 0) =>
  q.events.push({ type: 'leshy', what, x: e.x, y: e.y + 1500, n });
const inField = (q: Quest, x: number) => Math.max(q.level.field[0] + 900, Math.min(q.level.field[1] - 900, x));
const ridge = (q: Quest, x: number, dir: 1 | -1, vx: number) =>
  q.hazards.push({ kind: 'ridge', x: x + dir * 700, y: ground(q.level, x), vx: dir * vx, t: 0, life: 92 });

export function leshy(q: Quest, e: Foe) {
  const f = q.w.f[0],
    h = ground(q.level, e.x),
    mood = temper(e);
  if (e.hp <= 0 && e.state !== 'kneel') {
    enter(e, 'kneel');
    q.hiding = null;
    q.hazards = [];
    q.foes = q.foes.filter((o) => o === e);
    say(q, e, 'kneel');
  }
  e.y = h;
  switch (e.state) {
    case 'sleep':
      if (!q.locked) return;
      enter(e, 'wake');
      say(q, e, 'rise');
      return;
    case 'wake':
      e.face = way(q, e);
      if (e.t >= 100) enter(e, 'stride');
      return;
    case 'stride': {
      e.face = way(q, e);
      const d = Math.abs(e.x - f.x);
      // slow, but every step of his is three of anybody else's
      if (d > 2300) e.x = inField(q, e.x + e.face * (34 + mood * 8));
      if (e.t < WAIT[mood]) return;
      const next = PLANS[mood][e.n++ % 4];
      if (next === 'hide') {
        enter(e, 'sink');
        say(q, e, 'small');
      } else {
        enter(e, next === 'stomp' ? 'aim' : next === 'sweep' ? 'lift' : 'call');
        warn(q, e);
      }
      return;
    }
    case 'aim': // the foot hangs over the place where he has seen the wolf last
      if (e.t < 26) e.x = inField(q, e.x + Math.max(-60, Math.min(60, Math.trunc((f.x - e.x) / 10))));
      if (e.t >= 46 - mood * 4) {
        enter(e, 'stomp');
        deed(q, e);
        ridge(q, e.x, 1, 88 + mood * 12);
        ridge(q, e.x, -1, 88 + mood * 12);
      }
      return;
    case 'stomp':
      if (e.t < 5) {
        const [a, b, c] = heroBox(q);
        if (a < e.x + 950 && c > e.x - 950 && b < h + 700) harm(q, { damage: 112, dir: way(q, e), heavy: true });
      }
      if (e.t >= 20) enter(e, 'rest');
      return;
    case 'lift':
      if (e.t >= 36 - mood * 3) {
        enter(e, 'sweep');
        deed(q, e);
      }
      return;
    case 'sweep': // the staff goes over the head of whoever ducks
      if (e.t > 2 && e.t < 15) {
        const [a, , c, top] = heroBox(q);
        const from = Math.min(e.x - e.face * 600, e.x + e.face * 3900),
          to = Math.max(e.x - e.face * 600, e.x + e.face * 3900);
        if (a < to && c > from && top > h + 1420 && harm(q, { damage: 98, dir: e.face, heavy: true }) === 'parry') {
          enter(e, 'rest');
          e.t = -40;
        }
      }
      if (e.t >= 24) enter(e, 'rest');
      return;
    case 'call': {
      // cones as heavy as stones; where they are going to fall their shadow is first
      const every = 20 - mood * 2;
      if (e.t > 20 && e.t % every === 0 && e.t <= 20 + every * (5 + mood * 2)) {
        const k = Math.trunc(e.t / every),
          x = inField(q, f.x + ([0, 1700, -1700, 900, -900, 2600, -2600, 0, 1300][k % 9] ?? 0));
        q.hazards.push({ kind: 'cone', x, y: ground(q.level, x) + 9000, vx: 0, t: 0, life: 200 });
      }
      if (e.t >= 40 + every * (5 + mood * 2)) enter(e, 'rest');
      return;
    }
    case 'rest':
      if (e.t >= 58) enter(e, 'stride');
      return;
    case 'sink':
      if (e.t < 34) return;
      {
        const [a, b] = q.level.field,
          m = (a + b) >> 1,
          k = Math.trunc((b - a) / 3.4),
          right = (q.seed + e.n + mood) % 3;
        q.hiding = { x: [m - k, m, m + k], right, t: 0 };
        e.x = q.hiding.x[right];
        enter(e, 'hide');
      }
      return;
    case 'hide': {
      const g = q.hiding!;
      // whoever does not find him hears him laugh from below
      if (++g.t % 210 === 0) ridge(q, g.x[Math.trunc(g.t / 210) % 3], f.x > g.x[Math.trunc(g.t / 210) % 3] ? 1 : -1, 84);
      if (g.t >= HIDE) {
        q.hiding = null;
        enter(e, 'grow');
        say(q, e, 'tall');
      }
      return;
    }
    case 'grow':
      if (e.t >= 34) enter(e, 'stride');
      return;
    case 'found': // small and out of breath: now he can be struck as long as he likes
      if (e.t >= 170) {
        enter(e, 'grow');
        say(q, e, 'tall');
      }
      return;
    case 'kneel':
      e.face = way(q, e);
      // nobody makes peace nose to nose
      if (Math.abs(e.x - f.x) < 2100) e.x = inField(q, e.x - e.face * 40);
      return;
  }
}
/** One of the three heaps of moss has been struck. */
export function search(q: Quest, box: readonly number[] | null) {
  const g = q.hiding,
    e = q.foes.find((o) => o.kind === 'leshy');
  if (!g || !e || !box || g.t < 30 || q.w.f[0].touched) return;
  const n = g.x.findIndex((x) => box[0] < x + 520 && box[2] > x - 520 && box[1] < ground(q.level, x) + 1300);
  if (n < 0) return;
  q.w.f[0].touched = true;
  if (n === g.right) {
    q.hiding = null;
    enter(e, 'found');
    say(q, e, 'found', n);
    return;
  }
  q.events.push({ type: 'leshy', what: 'wrong', x: g.x[n], y: ground(q.level, g.x[n]) + 500, n });
  ridge(q, g.x[n], q.w.f[0].x > g.x[n] ? 1 : -1, 84);
}
