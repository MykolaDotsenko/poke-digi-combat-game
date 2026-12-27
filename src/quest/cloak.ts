import { deed, enter, harm, heroBox, warn } from './fray';
import { way } from './gait';
import { rings } from './heroes';
import { ground } from './land';
import { snuff } from './sky';
import type { Foe, Quest, QuestEvent } from './types';

/**
 * The one nobody made room for. First he only wants the stranger to go; then he takes the fire away, since he has never been let near it;
 * and at last he is as large as the night. A lit hearth and birds that sing are the two things he cannot bear.
 */

/** Ticks he leans over the fire, and ticks of the great breath. */
export const LEAN = 78,
  BREATH = 118;
/** How far his sleeve reaches along the ground. */
export const SLEEVE = 5200;
const WAIT = [66, 54, 40],
  PLANS = [
    ['reach', 'stars', 'reach', 'veil'],
    ['snuff', 'veil', 'reach', 'stars', 'reach'],
    ['slam', 'slam', 'mow', 'breath', 'slam', 'stars'],
  ] as const;
export const mood = (e: Foe) => (e.hp * 100 > e.max * 68 ? 0 : e.hp * 100 > e.max * 36 ? 1 : 2);
const say = (q: Quest, e: Foe, what: Extract<QuestEvent, { type: 'cloak' }>['what'], n = 0) =>
  q.events.push({ type: 'cloak', what, x: e.x, y: e.y + 1300, n });
const inField = (q: Quest, x: number, by = 1000) => Math.max(q.level.field[0] + by, Math.min(q.level.field[1] - by, x));

export function cloak(q: Quest, e: Foe) {
  const f = q.w.f[0],
    n = mood(e),
    dark = !!q.hearth && !q.hearth.lit,
    [from, to] = q.level.field,
    mid = (from + to) >> 1;
  e.y = ground(q.level, e.x);
  e.head ??= 0;
  if (e.hp <= 0 && e.state !== 'kneel') {
    enter(e, 'kneel');
    q.hazards = [];
    e.x = inField(q, q.hearth!.x + (f.x < q.hearth!.x ? 2600 : -2600));
    if (dark) Object.assign(q.hearth!, { lit: true, n: 0 });
    say(q, e, 'kneel');
  } else if (e.head < n && e.state !== 'kneel') {
    e.head = n;
    e.n = 0;
    q.hazards = [];
    enter(e, 'swap');
    say(q, e, 'grow', n);
  }
  // somebody has lit the fire again, right under his nose
  if (e.state !== 'kneel' && e.state !== 'swap' && q.events.some((o) => o.type === 'kindled')) {
    if (e.head < 2) e.x = inField(q, q.hearth!.x - way(q, e) * 1900);
    enter(e, 'choke');
    q.hazards = [];
    return void say(q, e, 'choke');
  }
  switch (e.state) {
    case 'sleep':
      if (!q.locked) return;
      e.face = way(q, e);
      enter(e, 'wake');
      return void say(q, e, 'rise');
    case 'wake':
    case 'swap':
      e.face = way(q, e);
      if (e.t >= (e.head === 2 ? 130 : 90)) enter(e, 'drift');
      return;
    case 'drift': {
      if (e.t % 14 === 0) e.face = way(q, e);
      if (n < 2) {
        // he keeps a table's length away, as he always has
        const want = inField(q, f.x - e.face * 3700),
          by = Math.max(-46, Math.min(46, Math.trunc((want - e.x) / 24)));
        e.vx = by;
        e.x = inField(q, e.x + by);
      } else e.x = inField(q, e.x + Math.max(-150, Math.min(150, Math.trunc((f.x - e.x) / 10))));
      if (e.t < WAIT[n]) return;
      e.vx = 0;
      e.face = way(q, e);
      const plan: readonly string[] = PLANS[n];
      let next = plan[e.n++ % plan.length];
      if (next === 'snuff' && dark) next = 'stars';
      if (next === 'snuff') {
        enter(e, 'lift');
        say(q, e, 'lean');
      } else if (next === 'breath') {
        enter(e, 'inhale');
        e.x = mid;
        say(q, e, 'breath');
      } else
        enter(e, next === 'reach' ? 'aim' : next === 'veil' ? 'sink' : next === 'stars' ? 'call' : next === 'slam' ? 'stomp' : 'stride');
      return void warn(q, e);
    }
    // ---- a sleeve along the ground, longer than any arm: over it, or behind him ----
    case 'aim':
      if (e.t < 26) e.face = way(q, e);
      if (e.t < 42 - n * 4) return;
      enter(e, 'reap');
      return void deed(q, e);
    case 'reap': {
      const far = Math.min(SLEEVE, e.t * 520),
        [a, b, c] = heroBox(q),
        [p, r] = e.face > 0 ? [e.x, e.x + far] : [e.x - far, e.x];
      if (e.t < 15 && a < r && c > p && b < e.y + 750 && harm(q, { damage: 84, dir: e.face, heavy: true }) === 'parry') enter(e, 'choke');
      else if (e.t >= 26) enter(e, 'rest');
      return;
    }
    // ---- he folds into himself and is somewhere else ----
    case 'sink':
      if (e.t === 24) say(q, e, 'veil');
      if (e.t < 40) return;
      e.x = inField(q, f.x - q.look * 2100);
      e.face = way(q, e);
      say(q, e, 'veil');
      enter(e, 'aim');
      return void warn(q, e);
    // ---- stars that have gone out ----
    case 'call':
      if (e.t < 34) return;
      enter(e, 'hail');
      return void deed(q, e);
    case 'hail': {
      const all = 3 + n * 2;
      if (e.t % 15 === 1 && e.t < 15 * all) {
        const k = Math.trunc(e.t / 15),
          x = inField(q, k % 2 ? f.x + (k % 4 === 1 ? 2300 : -2300) : f.x, 400);
        q.hazards.push({ kind: 'cone', x, y: ground(q.level, x) + 8600, vx: 0, t: 0, life: 200 });
      }
      if (e.t >= 15 * all + 40) enter(e, 'rest');
      return;
    }
    // ---- nobody ever made room for him there, so there shall be no fire at all ----
    case 'lift':
      e.x += Math.max(-150, Math.min(150, Math.trunc((q.hearth!.x + (e.x < q.hearth!.x ? -1300 : 1300) - e.x) / 5)));
      e.face = e.x < q.hearth!.x ? 1 : -1;
      if (e.t < LEAN) return;
      snuff(q);
      enter(e, 'sink');
      return;
    // ---- as large as the night: his hand comes down where one stands ----
    case 'stomp': {
      if (e.t < 40) e.x = inField(q, e.x + Math.max(-260, Math.min(260, Math.trunc((f.x - e.x) / 4))));
      if (e.t < 58) return;
      enter(e, 'strike');
      deed(q, e);
      const [a, b, c] = heroBox(q);
      if (a < e.x + 1250 && c > e.x - 1250 && b < e.y + 1100) harm(q, { damage: 118, dir: way(q, e), heavy: true });
      for (const s of [1, -1]) q.hazards.push({ kind: 'ridge', x: e.x + s * 1100, y: e.y, vx: s * 104, t: 0, life: 150 });
      return;
    }
    case 'strike':
      if (e.t >= 12) enter(e, 'rest');
      return;
    // ---- and it mows the field from end to end ----
    case 'stride':
      if (e.t === 1) e.face = f.x < mid ? -1 : 1;
      e.x += Math.max(-520, Math.min(520, Math.trunc(((e.face < 0 ? to - 700 : from + 700) - e.x) / 4)));
      if (e.t < 56) return;
      enter(e, 'sweep');
      e.vx = 0;
      return void deed(q, e);
    case 'sweep': {
      e.vx = Math.min(228, e.vx + 13);
      e.x += e.face * e.vx;
      const [a, b, c] = heroBox(q);
      if (a < e.x + 700 && c > e.x - 700 && b < e.y + 850) harm(q, { damage: 94, dir: e.face, heavy: true });
      if (e.face > 0 ? e.x < to - 900 : e.x > from + 900) return;
      e.x = inField(q, e.x, 900);
      e.vx = 0;
      enter(e, 'rest');
      return;
    }
    // ---- one breath, and there has never been any fire. Unless there are birds in it ----
    case 'inhale':
      e.x = q.hearth!.x + (f.x < q.hearth!.x ? 900 : -900);
      e.face = way(q, e);
      if (f.y === 0 && Math.abs(f.x - e.x) > 1700) f.x += e.face < 0 ? 14 : -14;
      if (q.echo === rings(q)) {
        enter(e, 'choke');
        return void say(q, e, 'birds');
      }
      if (e.t < BREATH) return;
      snuff(q);
      enter(e, 'blaze');
      return void say(q, e, 'blow');
    case 'blaze':
      if (e.t % 28 === 3 && e.t < 70)
        for (const s of [1, -1])
          q.hazards.push({ kind: 'ridge', x: q.hearth!.x + s * 600, y: ground(q.level, q.hearth!.x), vx: s * 118, t: 0, life: 170 });
      if (e.t >= 96) enter(e, 'rest');
      return;
    case 'choke':
      if (e.t >= (e.head === 2 ? 210 : 180)) enter(e, 'drift');
      return;
    case 'rest':
      if (e.t >= (n === 2 ? 96 : 78 - n * 8)) enter(e, 'drift');
      return;
    case 'kneel':
      e.vx = 0;
      e.face = q.hearth!.x > e.x ? 1 : -1;
      return;
  }
}
