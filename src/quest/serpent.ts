import { flame } from './embers';
import { deed, enter, harm, heroBox, warn } from './fray';
import { way } from './gait';
import { rings } from './heroes';
import { ground } from './land';
import type { Foe, Quest, QuestEvent } from './types';

/**
 * The one under the bridge. He has one body and three heads, and they take turns: while one is awake, the others watch or snore.
 * Something is stuck in his throat, and every breath of his is a cough of fire.
 */

/** Ticks he draws in air, and ticks he breathes out. */
export const INHALE = 92,
  BLAZE = 104;
const WAIT = [78, 64, 50],
  PLANS = [
    ['bite', 'flood', 'bite', 'hail'],
    ['lash', 'bite', 'flood', 'lash'],
    ['hail', 'lash', 'bite', 'flood'],
  ] as const;
/** Which of the heads is awake. */
export const awake = (e: Foe) => (e.hp * 100 > e.max * 66 ? 0 : e.hp * 100 > e.max * 33 ? 1 : 2);
/** How far the breath has come along the bridge, thousandths of a metre from the head. */
export const reach = (e: Foe) => e.t * 620;
const say = (q: Quest, e: Foe, what: Extract<QuestEvent, { type: 'serpent' }>['what'], n = 0) =>
  q.events.push({ type: 'serpent', what, x: e.x, y: e.y + 700, n });
const inField = (q: Quest, x: number, by = 900) => Math.max(q.level.field[0] + by, Math.min(q.level.field[1] - by, x));
/** The neck is long, but it is not a whip. */
function glide(e: Foe, x: number, y: number, k: number, max: number) {
  const toward = (d: number) => Math.max(-max, Math.min(max, Math.trunc(d / k) || Math.sign(d)));
  e.x += toward(x - e.x);
  e.y += toward(y - e.y);
}

export function serpent(q: Quest, e: Foe) {
  const f = q.w.f[0],
    h = ground(q.level, e.x),
    n = awake(e);
  e.head ??= 0;
  if (e.hp <= 0 && e.state !== 'kneel') {
    enter(e, 'kneel');
    q.hazards = [];
    q.foes = q.foes.filter((o) => o === e);
    say(q, e, 'kneel');
  } else if (e.head !== n && e.state !== 'kneel') {
    // this one has had enough; the next one wakes up
    e.head = n;
    e.n = 0;
    enter(e, 'swap');
    q.hazards = q.hazards.filter((o) => o.kind === 'flame');
    say(q, e, 'head', n);
  }
  switch (e.state) {
    case 'sleep':
      e.y = h - 6000;
      if (!q.locked) return;
      enter(e, 'wake');
      say(q, e, 'rise');
      return;
    case 'wake':
    case 'swap':
      e.face = way(q, e);
      glide(e, inField(q, f.x - e.face * 3600), h + 2700, 22, 130);
      if (e.t >= 112) enter(e, 'drift');
      return;
    case 'drift': {
      e.face = way(q, e);
      glide(e, inField(q, f.x - e.face * 2900), h + 1150 + Math.trunc(420 * Math.sin(e.t * 0.06)), 18, 74 + n * 10);
      if (e.t < WAIT[n]) return;
      const next = PLANS[n][e.n++ % 4];
      enter(e, next === 'bite' ? 'aim' : next === 'flood' ? 'inhale' : next === 'lash' ? 'lift' : 'call');
      if (next === 'flood') say(q, e, 'inhale');
      warn(q, e);
      return;
    }
    // ---- from above, where he has seen the wolf last ----
    case 'aim':
      glide(e, e.t < 30 ? inField(q, f.x) : e.x, h + 4300, 7, 260);
      if (e.t >= 50 - n * 4) {
        enter(e, 'strike');
        e.vy = 0;
      }
      return;
    case 'strike':
      e.vy -= 44;
      e.y = Math.max(h, e.y + e.vy);
      if (e.y > h) return;
      deed(q, e);
      {
        const [a, b, c] = heroBox(q);
        if (a < e.x + 950 && c > e.x - 950 && b < h + 1000) harm(q, { damage: 118, dir: way(q, e), heavy: true });
      }
      if (n) for (const s of [-1, 1]) flame(q, inField(q, e.x + s * 1900), 110);
      enter(e, 'rest');
      return;
    // ---- a breath over the whole bridge: up on the chains, or a howl that chokes it ----
    case 'inhale': {
      const [a, b] = q.level.field;
      if (e.t === 1) e.face = f.x < (a + b) >> 1 ? -1 : 1;
      glide(e, e.face < 0 ? b - 700 : a + 700, h + 700, 12, 240);
      if (q.echo === rings(q)) {
        enter(e, 'choke');
        say(q, e, 'choke');
        return;
      }
      if (e.t >= INHALE) {
        enter(e, 'blaze');
        say(q, e, 'blaze');
      }
      return;
    }
    case 'blaze': {
      const [a, b, c] = heroBox(q),
        far = reach(e),
        near = e.face < 0 ? c > e.x - far && a < e.x + 600 : a < e.x + far && c > e.x - 600;
      if (e.t > 3 && e.t < BLAZE - 12 && near && b < h + 1500) harm(q, { damage: 88, dir: e.face, heavy: true });
      if (e.t >= BLAZE) {
        enter(e, 'rest');
        e.t = -20;
      }
      return;
    }
    case 'choke':
      // he coughs and cannot stop: a long time to strike him
      glide(e, inField(q, e.x, 2400), h, 12, 120);
      if (e.t >= 190) enter(e, 'drift');
      return;
    // ---- low over the bridge from one end to the other ----
    case 'lift': {
      const [a, b] = q.level.field;
      if (e.t === 1) e.face = f.x < (a + b) >> 1 ? -1 : 1;
      glide(e, e.face < 0 ? b - 300 : a + 300, h + 120, 9, 300);
      if (e.t >= 58) {
        enter(e, 'sweep');
        e.vx = 0;
        deed(q, e);
      }
      return;
    }
    case 'sweep': {
      const [from, to] = q.level.field;
      e.vx = Math.min(236, e.vx + 16);
      e.x += e.face * e.vx;
      e.y = h + 60;
      const [a, b, c] = heroBox(q);
      if (a < e.x + 700 && c > e.x - 700 && b < h + 900 && harm(q, { damage: 96, dir: e.face, heavy: true }) === 'parry') {
        enter(e, 'choke');
        e.t = 70;
        return;
      }
      if (e.face > 0 ? e.x < to - 500 : e.x > from + 500) return;
      enter(e, 'rest');
      return;
    }
    // ---- sparks as heavy as stones ----
    case 'call':
      glide(e, inField(q, f.x + (f.x < (q.level.field[0] + q.level.field[1]) >> 1 ? 6500 : -6500)), h + 3600, 12, 200);
      e.face = way(q, e);
      if (e.t >= 46) {
        enter(e, 'hail');
        deed(q, e);
      }
      return;
    case 'hail': {
      const every = 21 - n * 3,
        all = 5 + n * 2;
      if (e.t % every === 0 && e.t <= every * all) {
        const k = Math.trunc(e.t / every),
          x = inField(q, f.x + ([0, 1700, -1700, 900, -900, 2600, -2600, 0, 1300][k % 9] ?? 0));
        q.hazards.push({ kind: 'cone', x, y: ground(q.level, x) + 9000, vx: 0, t: 0, life: 200 });
      }
      if (e.t >= every * all + 50) enter(e, 'rest');
      return;
    }
    case 'rest':
      // out of breath, chin on the planks
      if (e.t > 6) glide(e, e.x, h, 7, 200);
      if (e.t >= 92 - n * 6) enter(e, 'drift');
      return;
    case 'kneel': {
      e.face = way(q, e);
      const side = f.x < (q.level.field[0] + q.level.field[1]) >> 1 ? 1 : -1;
      glide(e, inField(q, f.x + side * 2700), h, 16, 90);
      return;
    }
  }
}
