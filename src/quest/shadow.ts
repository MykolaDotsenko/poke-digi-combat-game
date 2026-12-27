import { deed, enter, harm, heroBox, warn } from './fray';
import { way } from './gait';
import { rings } from './heroes';
import { ground } from './land';
import type { Foe, Quest, QuestEvent } from './types';

/**
 * The shadow that the thief has left behind. It has no face, so it takes the one that whoever comes misses most: for the wolf, his old leader.
 * It can do everything the pack could, except answer.
 */

/** Ticks for which it draws in the light, and for which the dark then runs out of it. */
export const GATHER = 100,
  FLOOD = 92;
const WAIT = [72, 58, 46],
  PLANS = [
    ['pounce', 'dash', 'pounce', 'gather'],
    ['pack', 'pounce', 'gather', 'dash'],
    ['dash', 'pack', 'pounce', 'gather', 'pounce'],
  ] as const;
/** Ticks of a leap, and what pulls it down. */
const FLIGHT = 36,
  WEIGHT = 13;
export const temper = (e: Foe) => (e.hp * 100 > e.max * 66 ? 0 : e.hp * 100 > e.max * 33 ? 1 : 2);
const say = (q: Quest, e: Foe, what: Extract<QuestEvent, { type: 'shadow' }>['what'], n = 0) =>
  q.events.push({ type: 'shadow', what, x: e.x, y: e.y + 1100, n });
const inField = (q: Quest, x: number, by = 1000) => Math.max(q.level.field[0] + by, Math.min(q.level.field[1] - by, x));
const wave = (q: Quest, e: Foe, speed: number) => {
  for (const s of [1, -1])
    q.hazards.push({ kind: 'ridge', x: e.x + s * 800, y: ground(q.level, e.x), vx: s * speed, t: 0, life: Math.trunc(30000 / speed) });
};

export function shadow(q: Quest, e: Foe) {
  const f = q.w.f[0],
    h = ground(q.level, e.x),
    n = temper(e),
    [from, to] = q.level.field;
  e.head ??= 0;
  if (e.hp <= 0 && e.state !== 'kneel') {
    enter(e, 'kneel');
    q.hazards = [];
    q.foes = q.foes.filter((o) => o === e);
    say(q, e, 'kneel');
  } else if (e.head !== n && e.state !== 'kneel' && e.state !== 'strike') {
    e.head = n;
    e.n = 0;
    e.y = h;
    enter(e, 'swap');
    q.hazards = [];
    say(q, e, 'grow', n);
  }
  if (e.state !== 'strike') e.y = h;
  switch (e.state) {
    case 'sleep':
      if (!q.locked) return;
      e.face = way(q, e);
      enter(e, 'wake');
      say(q, e, 'rise');
      return;
    case 'wake':
    case 'swap':
      e.face = way(q, e);
      if (e.t >= 100) enter(e, 'drift');
      return;
    case 'drift': {
      // round him, never quite near, the way the old one used to teach
      if (e.t % 12 === 0) e.face = way(q, e);
      const want = inField(q, f.x - e.face * 3300),
        by = Math.max(-1, Math.min(1, Math.trunc((want - e.x) / 60))) * (54 + n * 10);
      if (Math.abs(want - e.x) > 200) e.x = inField(q, e.x + by);
      e.vx = by;
      if (e.t < WAIT[n]) return;
      e.vx = 0;
      e.face = way(q, e);
      const plan: readonly string[] = PLANS[n],
        next = plan[e.n++ % plan.length];
      enter(e, next === 'pounce' ? 'aim' : next === 'dash' ? 'lift' : next === 'pack' ? 'call' : 'inhale');
      if (next === 'gather') {
        q.echo = 0;
        say(q, e, 'gather');
      }
      warn(q, e);
      return;
    }
    // ---- a leap to where the wolf stands ----
    case 'aim':
      e.face = way(q, e);
      if (e.t >= 42 - n * 4) {
        enter(e, 'strike');
        e.vx = Math.trunc((inField(q, f.x) - e.x) / FLIGHT);
        e.vy = (WEIGHT * FLIGHT) >> 1;
      }
      return;
    case 'strike': {
      e.x = inField(q, e.x + e.vx);
      e.vy -= WEIGHT;
      e.y = Math.max(h, e.y + e.vy);
      if (e.y > h) return;
      deed(q, e);
      const [a, b, c] = heroBox(q);
      if (a < e.x + 1050 && c > e.x - 1050 && b < h + 1000) harm(q, { damage: 116, dir: way(q, e), heavy: true });
      wave(q, e, 96 + n * 12);
      e.vx = 0;
      enter(e, 'rest');
      return;
    }
    // ---- flat on the ground from one end to the other ----
    case 'lift':
      if (e.t === 1) e.face = f.x < (from + to) >> 1 ? -1 : 1;
      if (e.t > 14) {
        const edge = e.face < 0 ? to - 800 : from + 800;
        e.x += Math.max(-420, Math.min(420, Math.trunc((edge - e.x) / 5)));
      }
      if (e.t >= 58) {
        enter(e, 'sweep');
        e.vx = 0;
        deed(q, e);
      }
      return;
    case 'sweep': {
      e.vx = Math.min(232 + n * 12, e.vx + 16);
      e.x += e.face * e.vx;
      const [a, b, c] = heroBox(q);
      if (a < e.x + 900 && c > e.x - 900 && b < h + 800 && harm(q, { damage: 92, dir: e.face, heavy: true }) === 'parry') {
        enter(e, 'choke');
        e.t = 70;
        return;
      }
      if (e.face > 0 ? e.x < to - 900 : e.x > from + 900) return;
      e.x = inField(q, e.x, 900);
      e.vx = 0;
      enter(e, 'rest');
      return;
    }
    // ---- everything that shines goes into it, unless somebody howls ----
    case 'inhale':
      if (e.t < 30) e.x += Math.max(-90, Math.min(90, Math.trunc((((from + to) >> 1) - e.x) / 8)));
      e.face = way(q, e);
      if (f.y === 0 && Math.abs(f.x - e.x) > 1500) f.x -= e.face * (12 + n * 3);
      if (q.echo === rings(q)) {
        enter(e, 'choke');
        say(q, e, 'choke');
        return;
      }
      if (e.t >= GATHER) {
        enter(e, 'blaze');
        say(q, e, 'flood');
      }
      return;
    case 'blaze':
      if (e.t % 30 === 2 && e.t < 70) wave(q, e, 112 + n * 10);
      if (e.t >= FLOOD) enter(e, 'rest');
      return;
    case 'choke':
      // so much light at once: it stands there with a body like anybody else
      q.echo = Math.max(q.echo, 100);
      if (e.t >= 190) enter(e, 'drift');
      return;
    // ---- it calls, and only shadows come ----
    case 'call':
      e.face = way(q, e);
      if (e.t >= 46) {
        enter(e, 'hail');
        deed(q, e);
      }
      return;
    case 'hail': {
      const every = 46 - n * 4,
        all = 2 + n;
      if (e.t % every === 1 && e.t < every * all) {
        const s = (Math.trunc(e.t / every) % 2 ? -1 : 1) as 1 | -1,
          x = s > 0 ? from - 1200 : to + 1200;
        q.foes.push({
          id: q.next++,
          kind: 'umbra',
          x,
          y: ground(q.level, x),
          vx: 0,
          vy: 0,
          face: s,
          hp: 60,
          max: 60,
          state: 'sweep',
          t: 0,
          n: 0,
          home: x,
          hurt: 0,
          loot: 0,
          stray: true,
        });
      }
      if (e.t >= every * all + 60) enter(e, 'rest');
      return;
    }
    case 'rest':
      if (e.t >= 90 - n * 6) enter(e, 'drift');
      return;
    case 'kneel':
      e.vx = 0;
      e.face = way(q, e);
      return;
  }
}
