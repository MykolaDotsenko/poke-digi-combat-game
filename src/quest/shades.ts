import { deed, enter, harm, heroBox, warn } from './fray';
import { drop, near, stagger, touches, walk, way } from './gait';
import { ground } from './land';
import { dim } from './souls';
import type { Foe, Quest } from './types';

/** Those who are left in Nava: a shadow of the pack, a mare's head that remembers how to gallop, a moth that eats light, a root with fingers. */

/** The shadow of a wolf. In the dark there is nothing to strike; in the light it has a body, and that makes it slow. */
export function umbra(q: Quest, e: Foe) {
  const d = near(q, e),
    lit = q.echo > 0;
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 5400 && Math.abs(q.floor - e.y) < 2600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 38) enter(e, 'roam');
      return;
    case 'roam':
      drop(q, e);
      if (e.t % 18 === 0) e.face = way(q, e);
      if (d > 1700 && Math.abs(e.x + e.face * 60 - e.home) < 8000) walk(q, e, e.face * (lit ? 24 : 62));
      if (e.t > (lit ? 70 : 46) && d < 2700) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 30) {
        enter(e, 'strike');
        deed(q, e);
        e.vx = e.face * 158;
        e.vy = 74;
      }
      return;
    case 'strike':
      if (e.t < 30 && Math.abs(e.x + e.vx - e.home) < 9500) walk(q, e, e.vx);
      if (e.t < 24 && touches(q, e)) {
        const r = harm(q, { damage: 70, dir: e.face });
        if (r === 'parry') {
          enter(e, 'reel');
          e.n = 56;
          e.vx = -e.face * 50;
          return;
        }
        if (r !== 'miss') e.vx >>= 1;
      }
      if (drop(q, e, 7) && e.t > 6) {
        e.vx = 0;
        enter(e, 'rest');
      }
      return;
    case 'rest':
      drop(q, e);
      if (e.t >= 50) enter(e, 'roam');
      return;
    case 'reel':
      if (stagger(q, e)) enter(e, 'rest');
      return;
    // ---- one of those the great shadow has called: it only runs by ----
    case 'sweep': {
      const [from, to] = q.level.field;
      e.x += e.face * 142;
      e.y = ground(q.level, e.x);
      if (touches(q, e)) harm(q, { damage: 60, dir: e.face, heavy: true });
      if (e.face > 0 ? e.x > to + 1500 : e.x < from - 1500) enter(e, 'dead');
      return;
    }
  }
}

/** A mare's head. It has no legs, but it has not noticed that yet. */
export function mare(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 6800 && Math.abs(q.floor - e.y) < 2600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 40) {
        enter(e, 'strike');
        deed(q, e);
        e.vx = 0;
      }
      return;
    case 'strike': {
      e.vx = Math.min(126, e.vx + 6);
      const wall = walk(q, e, e.face * e.vx),
        past = (e.x - q.w.f[0].x) * e.face > 3600;
      if (drop(q, e, 8)) e.vy = 46;
      if (touches(q, e)) {
        const r = harm(q, { damage: 76, dir: e.face, heavy: true });
        if (r !== 'miss') {
          enter(e, 'reel');
          e.n = r === 'parry' ? 80 : 34;
          e.vx = -e.face * 46;
          e.vy = 70;
          return;
        }
      }
      if (wall || past || Math.abs(e.x + e.face * 200 - e.home) > 11000) {
        // it has run into something, or lost him: now it lies on its ear and thinks
        enter(e, 'rest');
        if (wall) e.vy = 60;
        e.vx = 0;
      }
      return;
    }
    case 'rest':
      drop(q, e);
      if (e.t >= 72) {
        e.face = way(q, e);
        if (d < 11000) {
          enter(e, 'wake');
          warn(q, e);
        } else enter(e, 'sleep');
      }
      return;
    case 'reel':
      if (stagger(q, e)) enter(e, 'rest');
      return;
  }
}

/** A moth of ash. In the dark it means no harm to anybody; it loves the light, and it loves it so that nothing is left. */
export function moth(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (!e.n) e.n = e.y;
      if (d < 9500) enter(e, 'fly');
      return;
    case 'fly': {
      const after = q.echo > 0 && d < 8000 && Math.abs(q.floor - e.n) < 7000,
        side = e.id % 2 ? 1 : -1,
        tx = after ? f.x + side * 2600 : e.home + Math.trunc(1900 * Math.sin(e.t * 0.021 + e.id)),
        ty = after ? q.floor + f.y + 2900 : e.n + Math.trunc(520 * Math.sin(e.t * 0.043 + e.id));
      const most = after ? 96 : 34;
      e.x += Math.max(-most, Math.min(most, Math.trunc((tx - e.x) / 14)));
      e.y += Math.max(-most, Math.min(most, Math.trunc((ty - e.y) / 14)));
      if (e.t % 24 === 0) e.face = after ? way(q, e) : tx > e.x ? 1 : -1;
      if (!after) e.t = Math.min(e.t, 6000) % 6000;
      if (after && e.t % 96 > 80 && d < 4200) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      e.y += 9;
      if (!q.echo) return void enter(e, 'fly');
      if (e.t >= 34) {
        enter(e, 'strike');
        deed(q, e);
        e.vx = Math.max(-170, Math.min(170, Math.trunc((f.x - e.x) / 26)));
        e.vy = Math.max(-170, Math.trunc((q.floor + f.y + 700 - e.y) / 26));
      }
      return;
    case 'strike':
      e.x += e.vx;
      e.y += e.vy;
      if (e.t > 26) e.vy += 10;
      if (e.t < 40 && touches(q, e)) {
        const r = harm(q, { damage: 34, dir: e.vx >= 0 ? 1 : -1 });
        if (r === 'hit') dim(q, e.x, e.y + 300);
        if (r === 'parry') {
          enter(e, 'reel');
          e.n = 60;
          return;
        }
        if (r !== 'miss') return void enter(e, 'fly');
      }
      if (e.t >= 50) enter(e, 'fly');
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.t >= e.n) enter(e, 'fly');
      return;
  }
}

/** A root that has been holding on for so long that it holds everything. It comes up where one stands. */
export function hand(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  e.y = ground(q.level, e.x);
  switch (e.state) {
    case 'sleep':
      if (d < 3600 && Math.abs(q.floor - e.y) < 700) enter(e, 'roam');
      return;
    case 'roam': {
      // a crack runs after him, but not beyond its own piece of ground
      const x = Math.max(e.home - 3600, Math.min(e.home + 3600, e.x + Math.max(-90, Math.min(90, Math.trunc((f.x - e.x) / 5)))));
      if (Math.abs(ground(q.level, x) - e.y) < 300) e.x = x;
      if (d > 6500) return void enter(e, 'sleep');
      if (e.t > 44 && Math.abs(e.x - f.x) < 900 && f.y < 1400 && Math.abs(q.floor - e.y) < 700) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      if (e.t >= 34) {
        enter(e, 'strike');
        e.face = way(q, e);
        deed(q, e);
      }
      return;
    case 'strike':
      if (e.t < 9) {
        const [a, b, c] = heroBox(q);
        if (a < e.x + 620 && c > e.x - 620 && b < e.y + 1700) harm(q, { damage: 84, dir: way(q, e), heavy: true });
      }
      if (e.t >= 14) enter(e, 'rest');
      return;
    case 'rest':
      if (e.t >= 92) enter(e, 'sink');
      return;
    case 'sink':
      if (e.t >= 24) enter(e, 'roam');
      return;
    case 'reel':
      e.vx = 0;
      if (e.t >= e.n) {
        enter(e, 'rest');
        e.t = 40;
      }
      return;
  }
}
