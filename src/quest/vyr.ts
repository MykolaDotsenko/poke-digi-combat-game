import { deed, enter, harm, heroBox, warn } from './fray';
import { way } from './gait';
import { rings } from './heroes';
import { ground } from './land';
import type { Foe, Quest, QuestEvent } from './types';

/**
 * Vyrovii, the first ripple there ever was. He has rocked the great Fish to sleep since that night, and he has tied her down so that she
 * does not hear who calls. He fights with two anchors; what he cannot bear is her answer.
 */

/** Ticks his whirlpool draws, and ticks the great water gathers. */
export const DRAW = 122,
  GATHER = 84;
/** How far the anchor flies along the ground. */
export const CHAIN = 6000;
/** How near to the eye of the whirl nobody stays on his feet. */
export const EYE = 2300;
const WAIT = [64, 54, 42],
  PLANS = [
    ['anchor', 'rain', 'anchor', 'ride'],
    ['whirl', 'anchor', 'ride', 'rain', 'anchor'],
    ['slam', 'flood', 'anchor', 'slam', 'whirl', 'slam', 'rain'],
  ] as const;
const FIRST = { anchor: 'aim', rain: 'call', ride: 'stride', whirl: 'inhale', slam: 'stomp', flood: 'lift' } as const;
export const mood = (e: Foe) => (e.hp * 100 > e.max * 68 ? 0 : e.hp * 100 > e.max * 36 ? 1 : 2);
const say = (q: Quest, e: Foe, what: Extract<QuestEvent, { type: 'vyr' }>['what'], n = 0) =>
  q.events.push({ type: 'vyr', what, x: e.x, y: e.y + 1500, n });
const inField = (q: Quest, x: number, by = 1000) => Math.max(q.level.field[0] + by, Math.min(q.level.field[1] - by, x));

export function vyr(q: Quest, e: Foe) {
  const f = q.w.f[0],
    n = mood(e),
    [from, to] = q.level.field,
    mid = (from + to) >> 1;
  e.y = ground(q.level, e.x);
  e.head ??= 0;
  if (e.hp <= 0 && e.state !== 'kneel') {
    enter(e, 'kneel');
    q.hazards = [];
    e.x = inField(q, f.x + (f.x < mid ? 3000 : -3000));
    say(q, e, 'kneel');
  } else if (e.head < n && e.state !== 'kneel') {
    e.head = n;
    e.n = 0;
    q.hazards = [];
    enter(e, 'swap');
    say(q, e, 'grow', n);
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
      if (e.t >= 96) enter(e, 'drift');
      return;
    case 'drift': {
      if (e.t % 12 === 0) e.face = way(q, e);
      const want = inField(q, f.x - e.face * (3300 - n * 300)),
        most = 50 + n * 12;
      e.vx = Math.max(-most, Math.min(most, Math.trunc((want - e.x) / 20)));
      e.x = inField(q, e.x + e.vx);
      if (e.t < WAIT[n]) return;
      e.vx = 0;
      e.face = way(q, e);
      const plan: readonly (keyof typeof FIRST)[] = PLANS[n],
        next = plan[e.n++ % plan.length];
      enter(e, FIRST[next]);
      if (next === 'whirl') say(q, e, 'whirl');
      if (next === 'flood') say(q, e, 'gather');
      return void warn(q, e);
    }
    // ---- an anchor on its chain: along the ground there, and a little higher back ----
    case 'aim':
      if (e.t < 26) e.face = way(q, e);
      if (e.t < 42 - n * 4) return;
      enter(e, 'reap');
      return void deed(q, e);
    case 'reap': {
      const x = e.x + e.face * flung(e.t),
        back = e.t > 24,
        [a, b, c, d] = heroBox(q);
      if (e.t > 1 && e.t < 44 && a < x + 520 && c > x - 520 && b < e.y + (back ? 1500 : 850) && d > e.y + (back ? 500 : 0))
        if (harm(q, { damage: back ? 58 : 82, dir: (back ? -e.face : e.face) as 1 | -1, heavy: !back }) === 'parry')
          return void enter(e, 'choke');
      if (e.t >= 50) enter(e, 'rest');
      return;
    }
    // ---- pieces of the sea fall from above ----
    case 'call':
      if (e.t < 34) return;
      enter(e, 'hail');
      return void deed(q, e);
    case 'hail': {
      const all = 4 + n * 2;
      if (e.t % 14 === 1 && e.t < 14 * all) {
        const k = Math.trunc(e.t / 14),
          x = inField(q, k % 2 ? f.x + (k % 4 === 1 ? 2400 : -2400) : f.x, 400);
        q.hazards.push({ kind: 'cone', x, y: ground(q.level, x) + 8600, vx: 0, t: 0, life: 200 });
      }
      if (e.t >= 14 * all + 40) enter(e, 'rest');
      return;
    }
    // ---- he lies down, becomes a wave and goes through the whole field ----
    case 'stride':
      if (e.t === 1) e.face = e.x < mid ? 1 : -1;
      e.x += Math.max(-170, Math.min(170, Math.trunc(((e.face > 0 ? from + 1200 : to - 1200) - e.x) / 6)));
      if (e.t < 48) return;
      enter(e, 'sweep');
      e.vx = 0;
      return void deed(q, e);
    case 'sweep': {
      e.vx = Math.min(176 + n * 16, e.vx + 11);
      e.x += e.face * e.vx;
      const [a, b, c] = heroBox(q);
      if (a < e.x + 800 && c > e.x - 800 && b < e.y + 1000) harm(q, { damage: 84, dir: e.face, heavy: true });
      if (e.face > 0 ? e.x < to - 1100 : e.x > from + 1100) return;
      e.x = inField(q, e.x);
      e.vx = 0;
      return void enter(e, 'rest');
    }
    // ---- both anchors at once ----
    case 'stomp':
      if (e.t < 34) e.x = inField(q, e.x + Math.max(-190, Math.min(190, Math.trunc((f.x - way(q, e) * 900 - e.x) / 5))));
      if (e.t < 52) return;
      enter(e, 'strike');
      deed(q, e);
      {
        const [a, b, c] = heroBox(q);
        if (a < e.x + 1700 && c > e.x - 1700 && b < e.y + 1100) harm(q, { damage: 108, dir: way(q, e), heavy: true });
      }
      for (const s of [1, -1]) q.hazards.push({ kind: 'ridge', x: e.x + s * 1300, y: e.y, vx: s * 102, t: 0, life: 150 });
      return;
    case 'strike':
      if (e.t >= 14) enter(e, 'rest');
      return;
    // ---- a whirlpool: he is its eye. Somebody below may sneeze right into it ----
    case 'inhale':
      e.x += Math.max(-140, Math.min(140, Math.trunc((mid - e.x) / 8)));
      if (answers(q)) return void choke(q, e);
      if (f.state !== 'ko' && Math.abs(f.x - e.x) > 500 && f.y < 2600) f.x += way(q, e) * -Math.min(62, 12 + (e.t >> 1));
      if (e.t < DRAW) return;
      enter(e, 'blaze');
      say(q, e, 'burst');
      {
        const [a, , c] = heroBox(q);
        if (a < e.x + EYE && c > e.x - EYE) harm(q, { damage: 112, dir: way(q, e), heavy: true });
      }
      return;
    case 'blaze':
      if (e.t >= 60) enter(e, 'rest');
      return;
    // ---- the great water: it is only a wall for whoever stands still ----
    case 'lift':
      e.x += Math.max(-150, Math.min(150, Math.trunc((mid - e.x) / 8)));
      if (e.t === 1) e.face = f.x < mid ? -1 : 1;
      if (answers(q)) return void choke(q, e);
      if (e.t < GATHER) return;
      enter(e, 'rise');
      say(q, e, 'flood');
      q.hazards.push({
        kind: 'surge',
        x: e.face < 0 ? to - 200 : from + 200,
        y: e.y,
        vx: e.face * 122,
        t: 0,
        life: 400,
      });
      return;
    case 'rise':
      if (answers(q)) return void choke(q, e);
      if (e.t > 8 && !q.hazards.some((h) => h.kind === 'surge')) enter(e, 'rest');
      return;
    case 'choke':
      if (e.t >= 200) enter(e, 'drift');
      return;
    case 'rest':
      if (e.t >= 84 - n * 6) enter(e, 'drift');
      return;
    case 'kneel':
      e.vx = 0;
      e.face = way(q, e);
      return;
  }
}
/** How far from him the anchor is, `t` ticks after it has left his hand. */
export const flung = (t: number) =>
  t < 18 ? Math.trunc(CHAIN * Math.sin((t * Math.PI) / 36)) : t < 25 ? CHAIN : Math.max(700, CHAIN - (t - 25) * 260);
/** This very tick he has called, and from below somebody has answered. */
const answers = (q: Quest) => q.echo === rings(q);
function choke(q: Quest, e: Foe) {
  q.hazards = q.hazards.filter((h) => h.kind !== 'surge');
  enter(e, 'choke');
  say(q, e, 'choke');
}
