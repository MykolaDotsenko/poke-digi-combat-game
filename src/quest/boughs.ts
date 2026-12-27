import { FREE } from '../sim/constants';
import { maxHp, overlap } from '../sim/fighter';
import { deed, enter, harm, heroBox, warn } from './fray';
import { drop, near, stagger, touches, walk, way } from './gait';
import { ABYSS, ground } from './land';
import type { Foe, Hazard, Quest } from './types';

/** Who winters in the crown of the Oak: a snake that rolls, last year's leaves that remember being somebody, a raven of ash, a fire nobody sits by. */

/** All snakes sleep the winter through up here. This one was woken. It bites its own tail and rolls. */
export function hoop(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 6200 && Math.abs(q.floor - e.y) < 2600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 36) {
        enter(e, 'strike');
        deed(q, e);
        e.n = e.vx = 0;
      }
      return;
    case 'strike': {
      // there and back again, and then its head goes round
      e.vx = Math.min(132, e.vx + 5);
      const wall = walk(q, e, e.face * e.vx),
        past = (e.x - q.w.f[0].x) * e.face > 3000 || Math.abs(e.x + e.face * 200 - e.home) > 9500;
      drop(q, e, 8);
      if (touches(q, e)) {
        const r = harm(q, { damage: 68, dir: e.face, heavy: true });
        if (r !== 'miss') {
          enter(e, r === 'parry' ? 'reel' : 'rest');
          e.n = 70;
          e.vx = -e.face * 44;
          e.vy = 64;
          return;
        }
      }
      if (!wall && !past) return;
      if (e.n++) {
        e.vx = 0;
        return void enter(e, 'rest');
      }
      e.face = -e.face as 1 | -1;
      e.vx = 24;
      warn(q, e);
      return;
    }
    case 'rest':
      if (Math.abs(e.vx) > 3) walk(q, e, e.vx);
      e.vx = Math.trunc((e.vx * 88) / 100);
      drop(q, e);
      if (e.t >= 86) {
        e.face = way(q, e);
        if (d < 9500) {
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

/** Ticks a heap of leaves lies still before it is somebody again. */
export const HEAP = 130;
/** Last year's leaves in the shape of a man. A light blow only makes a heap of him; weight blows the heap away. */
export function sere(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 5200 && Math.abs(q.floor - e.y) < 2600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 40) enter(e, 'roam');
      return;
    case 'roam':
      drop(q, e);
      if (e.t % 16 === 0) e.face = way(q, e);
      if (d > 2300 && Math.abs(e.x + e.face * 60 - e.home) < 7500) walk(q, e, e.face * 34);
      if (e.t > 52 && d < 4200) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 34) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike':
      // nothing but a whirl
      if (Math.abs(e.x + e.face * 118 - e.home) < 9000) walk(q, e, e.face * 118);
      drop(q, e);
      if (touches(q, e) && harm(q, { damage: 62, dir: e.face }) === 'parry') {
        enter(e, 'sink');
        q.events.push({ type: 'heap', x: e.x, y: e.y + 400 });
        return;
      }
      if (e.t >= 44) enter(e, 'rest');
      return;
    case 'rest':
      drop(q, e);
      if (e.t >= 60) enter(e, 'roam');
      return;
    case 'sink':
      drop(q, e);
      if (e.t >= HEAP) {
        e.hp = e.max;
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'reel':
      if (stagger(q, e)) enter(e, 'roam');
      return;
  }
}

/** A raven of ash. It has been here since the fire went out, and it drops what it has. */
export function raven(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 11000) enter(e, 'fly');
      return;
    case 'fly': {
      const high = Math.max(q.floor + f.y, ground(q.level, f.x)) + 3700,
        tx = f.x + (e.n % 2 ? 2100 : -1700),
        ty = high + Math.trunc(260 * Math.sin(e.t * 0.06 + e.id));
      if (Math.abs(f.x - e.home) > 26000) return void enter(e, 'sleep');
      e.vx = Math.max(-190, Math.min(190, Math.trunc((tx - e.x) / 12)));
      e.x += e.vx;
      e.y += Math.max(-110, Math.min(110, Math.trunc((ty - e.y) / 14)));
      if (Math.abs(e.vx) > 30) e.face = e.vx > 0 ? 1 : -1;
      if (e.t > 84 + (e.id % 3) * 22 && d < 3400) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim': {
      // over him, and then three feathers one after another
      const tx = f.x + f.vx * 10;
      e.x += Math.max(-170, Math.min(170, Math.trunc((tx - e.x) / 5)));
      if (e.t < 34) return;
      if (e.t === 34) deed(q, e);
      if ((e.t - 34) % 15 === 0) q.hazards.push({ kind: 'quill', x: e.x, y: e.y, vx: 0, t: 0, life: 90 });
      if (e.t >= 64) {
        e.n++;
        enter(e, 'rest');
      }
      return;
    }
    case 'rest':
      // tired out, it comes down to where one can reach it
      e.x += Math.max(-80, Math.min(80, Math.trunc((f.x + e.face * 1500 - e.x) / 12)));
      e.y += Math.max(-90, Math.min(90, Math.trunc((q.floor + 1100 - e.y) / 14)));
      if (e.t >= 96) enter(e, 'fly');
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.t >= e.n + 20) {
        e.n = e.id;
        enter(e, 'fly');
      }
      return;
  }
}
/** A feather heavy with ash. */
export function quill(q: Quest, h: Hazard) {
  const low = ground(q.level, h.x);
  h.y -= Math.min(230, 60 + h.t * 14);
  if (overlap([h.x - 260, h.y, h.x + 260, h.y + 800], heroBox(q)) && harm(q, { damage: 38, dir: h.x < q.w.f[0].x ? 1 : -1 }) !== 'miss')
    h.life = 0;
  if (h.y <= low || h.y < ABYSS) {
    h.life = 0;
    if (low > ABYSS) q.events.push({ type: 'stuck', x: h.x, y: low });
  }
}

/** A fire that has gone out and wants to be warm. It hugs whoever is. Struck, it gives sparks; struck enough, it burns and is everybody's friend. */
export function doused(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  drop(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 5600 && Math.abs(q.floor - e.y) < 2000) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 34) enter(e, 'roam');
      return;
    case 'roam':
      if (e.t % 12 === 0) e.face = way(q, e);
      if (d > 700 && Math.abs(e.x + e.face * 60 - e.home) < 9000) walk(q, e, e.face * 44);
      if (d < 950 && Math.abs(q.floor + f.y - e.y) < 700) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike':
      // it does not mean to hurt; it is only so very cold
      if (d > 1500 || Math.abs(q.floor + f.y - e.y) > 1300) return void enter(e, 'roam');
      if (d > 500) walk(q, e, way(q, e) * 50);
      if (e.t % 22 === 0) harm(q, { damage: 9, dir: e.face, burn: true });
      return;
    case 'reel':
      if (stagger(q, e)) enter(e, 'roam');
      return;
    case 'blaze':
      e.vx = 0;
      if (e.n > 0 && d < 1500 && e.t % 8 === 0 && f.hp < maxHp(f) && FREE.has(f.state)) {
        f.hp = Math.min(maxHp(f), f.hp + 4);
        e.n -= 4;
      }
      return;
  }
}
