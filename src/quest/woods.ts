import { deed, enter, harm, heroBox, warn } from './fray';
import { drop, near, stagger, touches, walk, way } from './gait';
import { ground } from './land';
import type { Foe, Quest } from './types';

/** What lives in the walking forest. As in the meadows, everyone shows first what it is about to do. */

/** A stump with teeth. It waits until somebody wants to sit down. */
export function stump(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 1900 && Math.abs(q.floor - e.y) < 900) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 26) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike':
      if (e.t < 9) {
        walk(q, e, e.face * 90);
        const [a, b, c] = heroBox(q);
        if (a < e.x + 900 && c > e.x - 900 && b < e.y + 1050 && harm(q, { damage: 78, dir: e.face }) === 'parry') {
          e.n = 70;
          enter(e, 'reel');
          return;
        }
      }
      if (e.t >= 14) enter(e, 'rest');
      return;
    case 'rest':
      // its teeth are stuck in the ground
      if (e.t < 66) return;
      if (d >= 2600) return void enter(e, 'sleep');
      e.face = way(q, e);
      enter(e, 'aim');
      warn(q, e);
      return;
    case 'reel':
      if (stagger(q, e)) enter(e, 'rest');
      return;
  }
}
/** A light that leads astray. It circles where one would like to jump and burns whoever takes it for a lamp. */
export function wisp(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  switch (e.state) {
    case 'sleep':
      // `n` keeps the height it belongs to, even where there is no ground
      if (!e.n) e.n = e.y;
      if (d < 9000) enter(e, 'fly');
      return;
    case 'fly': {
      const tx = e.home + Math.trunc(1500 * Math.sin(e.t * 0.021 + e.id)),
        ty = e.n + Math.trunc(900 * Math.sin(e.t * 0.034 + e.id * 2));
      e.x += Math.max(-46, Math.min(46, Math.trunc((tx - e.x) / 12)));
      e.y += Math.max(-46, Math.min(46, Math.trunc((ty - e.y) / 12)));
      e.face = way(q, e);
      if (e.t > 100 && d < 3400) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      if (e.t >= 30) {
        enter(e, 'strike');
        deed(q, e);
        e.vx = Math.trunc((f.x - e.x) / 30);
        e.vy = Math.trunc((q.floor + f.y + 1000 - e.y) / 30);
      }
      return;
    case 'strike':
      e.x += e.vx;
      e.y += e.vy;
      if (touches(q, e)) {
        const r = harm(q, { damage: 46, dir: e.vx >= 0 ? 1 : -1 });
        if (r !== 'miss') {
          e.hp = 0;
          enter(e, 'dead');
          q.events.push({ type: 'burst', x: e.x, y: e.y + 300 });
          return;
        }
      }
      if (e.t >= 46) enter(e, 'fly');
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.t >= 20) enter(e, 'fly');
      return;
  }
}
/** A weaver of old wire. It hangs above the way on its thread and comes down on whoever passes below. */
export function weaver(q: Quest, e: Foe) {
  const d = near(q, e),
    low = ground(q.level, e.x) + 260;
  switch (e.state) {
    case 'sleep':
      // `n` keeps the height of its nest
      if (!e.n) e.n = e.y;
      if (d < 1500 && q.floor + q.w.f[0].y < e.y) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 24) {
        enter(e, 'strike');
        deed(q, e);
        e.vy = 0;
      }
      return;
    case 'strike':
      e.vy -= 13;
      e.y = Math.max(low, e.y + e.vy);
      if (touches(q, e) && harm(q, { damage: 70, dir: way(q, e), heavy: true }) === 'parry') e.t = -40;
      if (e.y === low) enter(e, 'rest');
      return;
    case 'rest':
      if (e.t >= 74) enter(e, 'rise');
      return;
    case 'rise':
      e.y += 44;
      if (e.y >= e.n) {
        e.y = e.n;
        enter(e, 'sleep');
      }
      return;
    case 'reel':
      if (e.t >= 22) enter(e, e.y > low + 900 ? 'rise' : 'rest');
      return;
  }
}
/** A boar grown over with bark. It runs straight on, and it stops only at something harder than its head. */
export function boar(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 7000 && Math.abs(q.floor - e.y) < 2200) {
        e.face = way(q, e);
        enter(e, 'roam');
      }
      return;
    case 'roam':
      drop(q, e);
      e.face = way(q, e);
      if (d > 5200) walk(q, e, e.face * 30);
      if (e.t > 44 && d < 6400) {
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
    case 'strike': {
      const hit = walk(q, e, e.face * Math.min(176, 70 + e.t * 9));
      drop(q, e);
      if (hit) {
        // it has met a wall, or the edge of a ravine
        e.n = 96;
        enter(e, 'reel');
        q.events.push({ type: 'clank', kind: e.kind, id: e.id, x: e.x + e.face * 700, y: e.y + 700, dir: e.face, heavy: true });
        return;
      }
      if (touches(q, e)) {
        const r = harm(q, { damage: 92, dir: e.face, heavy: true });
        if (r === 'parry' || r === 'block') {
          e.n = r === 'parry' ? 90 : 40;
          e.vx = -e.face * 40;
          enter(e, 'reel');
          return;
        }
      }
      if (e.t >= 58) enter(e, 'rest');
      return;
    }
    case 'rest':
      drop(q, e);
      if (e.t >= 52) enter(e, 'roam');
      return;
    case 'reel':
      if (stagger(q, e)) enter(e, 'roam');
      return;
  }
}
