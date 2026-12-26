import { boxOf, deed, enter, harm, heroBox, warn } from './fray';
import { drop, near, stagger, touches, walk, way } from './gait';
import { ground } from './land';
import type { Foe, Quest } from './types';
import { overlap } from '../sim/fighter';

/** What lives beside the river of fire and on its bridge. Everyone shows first what it is about to do. */

/** How far a coal reaches when it bursts. */
const BLAST = 1500;
/** Somewhere to burn: a patch of fire on the ground. */
export const flame = (q: Quest, x: number, life = 130) => q.hazards.push({ kind: 'flame', x, y: ground(q.level, x), vx: 0, t: 0, life });

/** A coal bursts, and does not ask who stands beside it. */
function burst(q: Quest, e: Foe) {
  enter(e, 'dead');
  e.hp = 0;
  e.vx = e.vy = 0;
  q.events.push({ type: 'fell', kind: e.kind, id: e.id, x: e.x, y: e.y + 500, dir: e.face, heavy: true });
  const [a, b, c] = heroBox(q);
  if (a < e.x + BLAST && c > e.x - BLAST && b < e.y + 1500) harm(q, { damage: 84, dir: way(q, e), heavy: true });
  for (const o of q.foes) {
    if (o === e || o.state === 'dead' || o.kind === q.level.boss || !overlap([e.x - BLAST, e.y - 400, e.x + BLAST, e.y + 1700], boxOf(o)))
      continue;
    if (o.kind === 'cinder') {
      if (o.state !== 'aim') enter(o, 'aim');
      o.t = Math.max(o.t, 26);
      continue;
    }
    o.hp = Math.max(0, o.hp - 150);
    const dir = o.x >= e.x ? 1 : -1;
    if (o.hp) {
      enter(o, 'reel');
      o.n = 34;
      o.vx = dir * 60;
    } else {
      enter(o, 'dead');
      o.vx = dir * 80;
      o.vy = 90;
    }
    q.events.push({
      type: o.hp ? 'hurt' : 'fell',
      kind: o.kind,
      id: o.id,
      x: o.x,
      y: o.y + 700,
      dir,
      heavy: true,
    });
  }
}
/** A coal that has fallen out of the fire. It wants to be warm beside somebody; struck, it flies and bursts wherever it comes down. */
export function cinder(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 5600 && Math.abs(q.floor - e.y) < 2600) {
        e.face = way(q, e);
        enter(e, 'roam');
      }
      return;
    case 'roam':
      e.face = way(q, e);
      if (walk(q, e, e.face * 58) && e.vy === 0) e.vy = 100;
      if (drop(q, e, 9)) e.vy = 52;
      if (d < 1300 && Math.abs(q.floor + q.w.f[0].y - e.y) < 1800) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      drop(q, e);
      if (e.t >= 44) burst(q, e);
      return;
    case 'reel':
      e.x += e.vx;
      if ((drop(q, e, 8) && e.t > 6) || e.t > 70) burst(q, e);
      return;
  }
}
/** A flying spark with a long tail that calls itself a dragon. It comes down slantwise and leaves the place burning. */
export function kite(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (!e.n) e.n = e.y;
      if (d < 9500) enter(e, 'fly');
      return;
    case 'fly': {
      // it keeps to his height, but does not leave its own stretch of the river
      const tx = Math.max(e.home - 7000, Math.min(e.home + 7000, f.x + e.face * -3000)) + Math.trunc(900 * Math.sin(e.t * 0.05)),
        ty = Math.max(e.n - 1200, q.floor + 3300) + Math.trunc(420 * Math.sin(e.t * 0.08 + e.id));
      e.x += Math.max(-88, Math.min(88, Math.trunc((tx - e.x) / 14)));
      e.y += Math.max(-60, Math.min(60, Math.trunc((ty - e.y) / 14)));
      if (e.t % 90 === 0 || d > 4600) e.face = way(q, e);
      if (e.t > 96 && d < 5000 && d > 1200) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      e.y += 6;
      if (e.t >= 34) {
        enter(e, 'strike');
        deed(q, e);
        e.vx = Math.max(-190, Math.min(190, Math.trunc((f.x - e.x) / 24)));
        e.vy = Math.min(-40, Math.trunc((q.floor + f.y + 500 - e.y) / 24));
      }
      return;
    case 'strike': {
      e.x += e.vx;
      e.y += e.vy;
      if (touches(q, e)) {
        const r = harm(q, { damage: 68, dir: e.vx >= 0 ? 1 : -1 });
        if (r === 'parry' || r === 'block') {
          e.vx = -e.vx >> 1;
          e.vy = 40;
          enter(e, 'reel');
          return;
        }
      }
      const h = ground(q.level, e.x);
      if (h > -6000 && e.y <= h + 120) {
        e.y = h + 120;
        flame(q, e.x);
        enter(e, 'rest');
      } else if (e.t >= 34) enter(e, 'fly');
      return;
    }
    case 'rest':
      // the nose is stuck in the ground
      if (e.t >= 64) enter(e, 'fly');
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (ground(q.level, e.x) > -6000) drop(q, e, 5);
      if (e.t >= 40) enter(e, 'fly');
      return;
  }
}
/** Once it took the toll. Its shield is an iron door, and it knows only one word. */
export function warden(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 6200 && Math.abs(q.floor - e.y) < 2400) {
        e.face = way(q, e);
        enter(e, 'roam');
      }
      return;
    case 'roam':
      drop(q, e);
      // it turns slowly: whoever is behind it has time for a blow
      if (e.face !== way(q, e)) {
        if (++e.n > 38) {
          e.n = 0;
          e.face = way(q, e);
        }
        return;
      }
      e.n = 0;
      if (d > 2100) walk(q, e, e.face * 34);
      if (e.t > 46 && d < 2500) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 38) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike':
      if (e.t < 4) walk(q, e, e.face * 120);
      if (e.t > 2 && e.t < 10) {
        const [a, b, c] = heroBox(q),
          from = Math.min(e.x, e.x + e.face * 2700),
          to = Math.max(e.x, e.x + e.face * 2700);
        if (a < to && c > from && b < e.y + 1500 && harm(q, { damage: 98, dir: e.face, heavy: true }) === 'parry') {
          enter(e, 'rest');
          e.t = -50;
          return;
        }
      }
      if (e.t >= 16) enter(e, 'rest');
      return;
    case 'rest':
      drop(q, e);
      if (e.t >= 76) enter(e, 'roam');
      return;
    case 'reel':
      if (stagger(q, e)) {
        enter(e, 'rest');
        e.t = 40;
      }
      return;
  }
}
/** It sits in warm pitch and is content. It spits only at those who come by, that is, at everybody. */
export function toad(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 8200 && Math.abs(q.floor - e.y) < 4200) enter(e, 'roam');
      return;
    case 'roam':
      drop(q, e);
      e.face = way(q, e);
      if (d > 11000) return void enter(e, 'sleep');
      if (e.t > 34) {
        enter(e, d < 1900 ? 'flee' : 'aim');
        if (d < 1900) e.vy = 118;
        else warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 36) {
        enter(e, 'strike');
        deed(q, e);
        // it comes down where he will be
        const n = 62;
        q.hazards.push({
          kind: 'pitch',
          x: e.x + e.face * 500,
          y: e.y + 900,
          vx: Math.trunc((Math.max(-7500, Math.min(7500, f.x + q.pace * 22 - e.x)) - e.face * 500) / n),
          vy: 4 * n + Math.trunc((q.floor - e.y - 900) / n),
          t: 0,
          life: 200,
        });
      }
      return;
    case 'strike':
      if (e.t >= 20) enter(e, 'rest');
      return;
    case 'rest':
      drop(q, e);
      if (e.t >= 58) enter(e, 'roam');
      return;
    case 'flee': {
      // a heavy leap over his head, or away from him
      const to = e.x - e.face * 96;
      if (e.vy !== 0 && Math.abs(ground(q.level, to, to > e.x ? 1 : -1) - ground(q.level, e.x)) < 400 && Math.abs(to - e.home) < 3000)
        e.x = to;
      if (drop(q, e, 8) && e.t > 4) enter(e, 'rest');
      return;
    }
    case 'reel':
      if (stagger(q, e)) enter(e, 'rest');
      return;
  }
}
