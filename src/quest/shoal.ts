import { overlap } from '../sim/fighter';
import { deed, enter, harm, heroBox, warn } from './fray';
import { drop, near, stagger, touches, walk, way } from './gait';
import { ABYSS, ground } from './land';
import type { Foe, Hazard, Quest } from './types';

/** Who is left on the shore when the sea stands still: a crab with a borrowed house, a bird that aims badly, a lamp of jelly, a wet one, an eel. */

const water = (q: Quest) => q.level.sea ?? ABYSS;
const level = (q: Quest, e: Foe) => Math.abs(q.floor - e.y) < 2600;

/** A crab in somebody's jug. The jug stops light blows from the front; weight turns the whole house over, and then he waves his legs. */
export const OVER = 118;
export function crab(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 5200 && level(q, e)) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 34) enter(e, 'roam');
      return;
    case 'roam': {
      drop(q, e);
      if (e.t % 26 === 1) e.face = way(q, e);
      // sideways, as they do: two steps to him, one step back
      const by = (e.t % 48 < 32 ? 1 : -1) * e.face * 38;
      if (Math.abs(e.x + by - e.home) < 6500 && (d > 1500 || by * e.face < 0)) walk(q, e, by);
      if (e.t > 46 && d < 2600) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      drop(q, e);
      if (e.t >= 28) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike': {
      if (e.t < 13) walk(q, e, e.face * 104);
      const [a, b, c] = heroBox(q),
        [p, r] = e.face > 0 ? [e.x, e.x + 1250] : [e.x - 1250, e.x];
      if (e.t > 2 && e.t < 14 && a < r && c > p && b < e.y + 950 && harm(q, { damage: 66, dir: e.face }) === 'parry') {
        e.n = 1;
        return void enter(e, 'rest');
      }
      if (e.t >= 24) {
        e.n = 0;
        enter(e, 'rest');
      }
      return;
    }
    case 'rest':
      if (Math.abs(e.vx) > 3) walk(q, e, e.vx);
      e.vx = Math.trunc((e.vx * 88) / 100);
      drop(q, e);
      if (e.t >= (e.n ? OVER : 46)) {
        e.n = 0;
        enter(e, 'roam');
      }
      return;
    case 'reel':
      if (stagger(q, e)) {
        e.n = 0;
        enter(e, 'roam');
      }
      return;
  }
}

/** Ticks his beak stays in the ground. */
export const STUCK = 104;
/** A cormorant. He dives at whatever moves, and the sea is not where it used to be. */
export function diver(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e),
    low = Math.max(ground(q.level, e.x), water(q));
  switch (e.state) {
    case 'sleep':
      if (d < 10000) enter(e, 'fly');
      return;
    case 'fly': {
      if (Math.abs(f.x - e.home) > 20000) return void enter(e, 'sleep');
      const tx = f.x + (e.n % 2 ? 2300 : -1900),
        ty = Math.max(q.floor + f.y, ground(q.level, f.x)) + 3900 + Math.trunc(240 * Math.sin(e.t * 0.05 + e.id));
      e.vx = Math.max(-170, Math.min(170, Math.trunc((tx - e.x) / 14)));
      e.x += e.vx;
      e.y += Math.max(-100, Math.min(100, Math.trunc((ty - e.y) / 16)));
      if (Math.abs(e.vx) > 30) e.face = e.vx > 0 ? 1 : -1;
      if (e.t > 78 && d < 3400) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      // right over him, then a breath in which one may step aside
      if (e.t < 26) e.x += Math.max(-150, Math.min(150, Math.trunc((f.x + f.vx * 8 - e.x) / 5)));
      e.y += e.t < 26 ? 8 : 20;
      if (e.t >= 40) {
        enter(e, 'strike');
        e.vy = -90;
        deed(q, e);
      }
      return;
    case 'strike':
      e.vy = Math.max(-265, e.vy - 24);
      e.y += e.vy;
      if (overlap([e.x - 380, e.y, e.x + 380, e.y + 900], heroBox(q)) && harm(q, { damage: 58, dir: way(q, e) }) === 'parry') {
        enter(e, 'reel');
        e.n = 60;
        return;
      }
      if (e.y > low) return;
      e.y = low;
      e.n++;
      if (low === water(q)) {
        q.events.push({ type: 'plunge', x: e.x, y: low });
        return void enter(e, 'flee');
      }
      q.events.push({ type: 'stranded', x: e.x, y: low });
      return void enter(e, 'rest');
    case 'flee':
      // here there was water, for once
      e.y = low - Math.trunc(900 * Math.sin((e.t * Math.PI) / 40));
      if (e.t >= 40) enter(e, 'fly');
      return;
    case 'rest':
      e.y = low;
      if (e.t >= STUCK) enter(e, 'fly');
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.t >= e.n + 16) {
        e.n = e.id;
        enter(e, 'fly');
      }
      return;
  }
}

/** Ticks she is dark, ticks she is full of light. */
export const DIM = 128,
  LIT = 66;
/** A lamp of jelly that has lost its sea. While she shines one does not touch her; in between she is only wet. */
export function jelly(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e),
    low = Math.max(ground(q.level, e.x), water(q));
  const hover = () => {
    const ty = Math.max(low, q.floor) + 900 + Math.trunc(420 * Math.sin((e.t + e.id * 40) * 0.035));
    e.y += Math.max(-34, Math.min(34, Math.trunc((ty - e.y) / 12)));
    if (d < 8000 && Math.abs(e.x + way(q, e) * 18 - e.home) < 5200 && d > 300) e.x += way(q, e) * 18;
  };
  switch (e.state) {
    case 'sleep':
      if (d < 8500) enter(e, 'roam');
      return;
    case 'roam':
      e.face = way(q, e);
      hover();
      if (e.t >= DIM) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 26) {
        enter(e, 'blaze');
        deed(q, e);
      }
      return;
    case 'blaze':
      hover();
      if (overlap([e.x - 700, e.y - 250, e.x + 700, e.y + 1150], heroBox(q))) harm(q, { damage: 54, dir: f.x < e.x ? -1 : 1 });
      if (e.t >= LIT) enter(e, 'roam');
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 88) / 100);
      if (e.t >= e.n + 10) enter(e, 'roam');
      return;
  }
}

/** The wet one: a puddle with eyes. He gets up, throws two handfuls of the sea, and is a puddle again. */
export function wrack(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e);
  switch (e.state) {
    case 'sleep':
      drop(q, e);
      if (d < 5600 && level(q, e)) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      drop(q, e);
      if (e.t >= 26) enter(e, 'aim');
      return;
    case 'aim':
      if (e.t < 20) e.face = way(q, e);
      if (e.t >= 32) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike':
      if (e.t === 2 || e.t === 20) {
        // a handful flies as far as he stood when it left the hand
        const air = 46,
          by = Math.max(700, Math.min(5200, d - (e.t === 2 ? 0 : 900)));
        q.hazards.push({
          kind: 'drop',
          x: e.x + e.face * 300,
          y: e.y + 1200,
          vx: e.face * Math.trunc(by / air),
          vy: 156,
          t: 0,
          life: 120,
        });
      }
      if (e.t >= 34) enter(e, 'rest');
      return;
    case 'rest':
      if (e.t >= 66) enter(e, 'sink');
      return;
    case 'sink':
      if (e.t >= 26) enter(e, 'roam');
      return;
    case 'roam': {
      // under the sand, to where he can throw again
      const want = f.x + (e.id % 2 ? 1 : -1) * 3300,
        by = Math.max(-74, Math.min(74, Math.trunc((want - e.x) / 8)));
      if (Math.abs(e.x + by - e.home) < 7000) walk(q, e, by || 1);
      drop(q, e);
      if (e.t >= 58 && d > 1300 && d < 5600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      } else if (e.t > 160) enter(e, 'sleep');
      return;
    }
    case 'reel':
      if (stagger(q, e)) enter(e, 'sink');
      return;
  }
}
/** A handful of the sea in the air. */
export function handful(q: Quest, h: Hazard) {
  const low = Math.max(ground(q.level, h.x), water(q));
  h.x += h.vx;
  h.y += h.vy = (h.vy ?? 0) - 8;
  const met =
    overlap([h.x - 300, h.y - 300, h.x + 300, h.y + 300], heroBox(q)) && harm(q, { damage: 46, dir: h.vx >= 0 ? 1 : -1 }) !== 'miss';
  if (h.y > low + 150 && !met) return;
  h.life = 0;
  q.events.push({ type: 'plunge', x: h.x, y: Math.max(low, h.y) });
}

/** An eel under the gaps. Bubbles come first, then he. */
export function eel(q: Quest, e: Foe) {
  const deep = water(q) - 1500;
  switch (e.state) {
    case 'sleep':
      e.y = deep;
      if (near(q, e) < 7600 && e.t > 74 + (e.id % 3) * 22) {
        enter(e, 'aim');
        q.events.push({ type: 'foam', x: e.x, y: water(q) });
      }
      return;
    case 'aim':
      if (e.t < 40) return;
      enter(e, 'strike');
      // as high as the breast of whoever stands beside the gap
      e.vy = Math.trunc(Math.sqrt(16 * Math.max(3200, q.floor + 1000 - deep)));
      e.face = way(q, e);
      return void deed(q, e);
    case 'strike':
      e.vy -= 8;
      e.y += e.vy;
      if (touches(q, e)) harm(q, { damage: 48, dir: way(q, e) });
      if (e.y > deep || e.vy > 0) return;
      e.y = deep;
      e.vy = 0;
      return void enter(e, 'sleep');
    case 'reel':
      enter(e, 'strike');
      return;
  }
}
