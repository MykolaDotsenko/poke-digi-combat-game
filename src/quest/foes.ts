import { overlap } from '../sim/fighter';
import { ABYSS, ground } from './land';
import { RULERS, deed, enter, harm, heroBox, warn } from './fray';
import { drop, near, touches, walk, way } from './gait';
import { doused, hoop, quill, raven, sere } from './boughs';
import { cloak } from './cloak';
import { cinder, flame, kite, toad, warden } from './embers';
import { lady } from './lady';
import { leshy } from './leshy';
import { serpent } from './serpent';
import { hand, mare, moth, umbra } from './shades';
import { shadow } from './shadow';
import { crab, diver, eel, handful, jelly, wrack } from './shoal';
import { vyr } from './vyr';
import { boar, stump, weaver, wisp } from './woods';
import type { Foe, Quest } from './types';

/** What lives in the frozen meadows. Every one of them shows what it is about to do before it does it. */

const SCREEN = 13000;
/** A ball of thorns and old wire. It has nothing against anybody, it only cannot stop. */
function roller(q: Quest, e: Foe) {
  if (e.state === 'sleep') {
    if (near(q, e) > 9500) return;
    e.face = way(q, e);
    enter(e, 'roam');
  }
  if (e.state === 'reel') return void enter(e, 'roam');
  const h = ground(q.level, e.x);
  if (walk(q, e, e.face * 74)) {
    if (e.stray && h > ABYSS) e.vy = Math.max(e.vy, 150);
    else e.face = -e.face as 1 | -1;
    if (e.stray) e.x += e.face * 74;
  }
  if (drop(q, e, 7)) e.vy = 34 + ((e.t * 7 + e.id * 13) % 40);
  if (e.y < ABYSS + 600) enter(e, 'dead');
  if (touches(q, e) && harm(q, { damage: 58, dir: e.face }) !== 'miss') {
    e.hp = 0;
    enter(e, 'dead');
    e.vy = 90;
    q.events.push({ type: 'fell', kind: e.kind, id: e.id, x: e.x, y: e.y + 500, dir: e.face, heavy: false });
  }
}
/** A scarecrow on one leg. While nobody looks, it is only a scarecrow. */
function straw(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 4300 && Math.abs(q.floor - e.y) < 2600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 34) enter(e, 'roam');
      return;
    case 'roam': {
      const down = drop(q, e, 8);
      if (down && e.vx) {
        e.vx = 0;
        q.events.push({ type: 'deed', kind: 'straw', id: 0, x: e.x, y: e.y, dir: 0, heavy: false }); // the thud of the pole
      }
      if (!down) return void walk(q, e, e.vx);
      e.face = way(q, e);
      if (d < 1850 && e.t > 12) {
        enter(e, 'aim');
        warn(q, e);
      } else if (e.t >= 26) {
        e.t = 0;
        if (Math.abs(e.x + e.face * 900 - e.home) < 7500 && d < 9000) {
          e.vx = e.face * 52;
          e.vy = 72;
        }
      }
      return;
    }
    case 'aim':
      if (e.t >= 30) {
        enter(e, 'strike');
        deed(q, e);
      }
      return;
    case 'strike':
      // it spins with both arms out: over the head of whoever ducks, and it cannot reach a jumper
      if (e.t > 2 && e.t < 15) {
        const [a, b, c, h] = heroBox(q);
        if (a < e.x + 1800 && c > e.x - 1800 && b < e.y + 1750 && h > e.y + 1420) {
          if (harm(q, { damage: 88, dir: way(q, e), heavy: true }) === 'parry') {
            enter(e, 'reel');
            e.n = 60;
          }
        }
      }
      if (e.t >= 20) enter(e, 'rest');
      return;
    case 'rest':
      if (e.t >= 48) enter(e, 'roam');
      return;
    case 'reel':
      if (Math.abs(e.vx) > 3) walk(q, e, e.vx);
      e.vx = Math.trunc((e.vx * 86) / 100);
      if (drop(q, e, 8) && e.t >= e.n) {
        e.vx = 0;
        enter(e, 'roam');
      }
      return;
  }
}
/** A magpie of tin and wire. It does not want to fight, it wants whatever shines. */
function magpie(q: Quest, e: Foe) {
  const f = q.w.f[0],
    d = near(q, e),
    high = Math.max(ground(q.level, e.x), q.floor - 1500);
  switch (e.state) {
    case 'sleep':
      if (d < 8500) enter(e, 'fly');
      return;
    case 'fly': {
      const side = e.n % 2 ? 1 : -1,
        tx = f.x + side * 3100,
        ty = Math.max(high, q.floor) + 2900 + Math.trunc(260 * Math.sin(e.t * 0.07));
      if (Math.abs(f.x - e.home) > 15000) return;
      e.vx += Math.max(-7, Math.min(7, Math.trunc((tx - e.x) / 40) - e.vx));
      e.vy += Math.max(-7, Math.min(7, Math.trunc((ty - e.y) / 24) - e.vy));
      e.vx = Math.max(-130, Math.min(130, e.vx));
      e.x += e.vx;
      e.y += e.vy;
      e.face = way(q, e);
      if (e.t > 110 && d < 4200 && d > 1400) {
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    }
    case 'aim':
      e.y += 12;
      e.x -= e.face * 14;
      e.face = way(q, e);
      if (e.t >= 28) {
        enter(e, 'strike');
        deed(q, e);
        const n = 26;
        e.vx = Math.trunc((f.x + e.face * 400 - e.x) / n);
        e.vy = Math.trunc((q.floor + f.y + 900 - e.y) / n);
      }
      return;
    case 'strike':
      e.x += e.vx;
      e.y += e.vy;
      if (e.t > 26) e.vy += 9;
      if (e.t < 40 && touches(q, e)) {
        const r = harm(q, { damage: 40, dir: e.face });
        if (r === 'hit') {
          const n = Math.min(5, q.purse);
          q.purse -= n;
          e.loot += n;
          if (n) q.events.push({ type: 'lost', x: e.x, y: e.y });
          enter(e, 'flee');
        } else if (r === 'parry') {
          enter(e, 'reel');
          e.n = 50;
        } else if (r === 'block') enter(e, 'flee');
      }
      if (e.t >= 54) {
        e.n++;
        enter(e, 'fly');
      }
      return;
    case 'flee':
      e.x += e.face * 62;
      e.y += e.t < 40 ? 62 : Math.trunc(20 * Math.sin(e.t * 0.09));
      if (e.t >= 200) {
        e.n++;
        enter(e, 'fly');
      }
      return;
    case 'reel':
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.y > ground(q.level, e.x)) e.y = Math.max(ground(q.level, e.x), e.y + e.vy);
      if (e.t >= e.n) enter(e, 'fly');
      return;
  }
}
/** The one who ploughs from below: a hill with grass on its back and a stone in front of its face. */
function mound(q: Quest, e: Foe) {
  const d = near(q, e);
  switch (e.state) {
    case 'sleep':
      if (d < 5600) {
        e.face = way(q, e);
        enter(e, 'wake');
        warn(q, e);
      }
      return;
    case 'wake':
      if (e.t >= 40) enter(e, 'roam');
      return;
    case 'roam':
      if (e.t % 40 === 1) e.face = way(q, e); // it turns slowly: whoever is quick gets behind it
      if (Math.abs(e.x + e.face * 26 - e.home) < 6000 && d > 1500) walk(q, e, e.face * 26);
      drop(q, e);
      if (e.t > 70 && d < 5200) {
        e.face = way(q, e);
        enter(e, 'aim');
        warn(q, e);
      }
      return;
    case 'aim':
      if (e.t >= 42) {
        enter(e, 'strike');
        deed(q, e);
        q.hazards.push({ kind: 'ridge', x: e.x + e.face * 700, y: e.y, vx: e.face * 92, t: 0, life: 62 });
      }
      return;
    case 'strike':
      if (e.t < 8) {
        const [a, b, c] = heroBox(q);
        if (a < e.x + 1500 && c > e.x - 1500 && b < e.y + 900) harm(q, { damage: 96, dir: way(q, e), heavy: true });
      }
      if (e.t >= 16) enter(e, 'rest');
      return;
    case 'rest':
      if (e.t >= 84) enter(e, 'roam');
      return;
    case 'reel':
      walk(q, e, e.vx || 1);
      e.vx = Math.trunc((e.vx * 9) / 10);
      if (e.t >= e.n) enter(e, 'roam');
      return;
  }
}

const KINDS = {
  roller,
  straw,
  magpie,
  mound,
  lady,
  stump,
  wisp,
  weaver,
  boar,
  leshy,
  cinder,
  kite,
  warden,
  toad,
  serpent,
  umbra,
  mare,
  moth,
  hand,
  shadow,
  hoop,
  sere,
  raven,
  doused,
  cloak,
  crab,
  diver,
  jelly,
  wrack,
  eel,
  vyr,
};
export function foes(q: Quest) {
  const x = q.w.f[0].x;
  for (const e of [...q.foes]) {
    if (e.state === 'dead') {
      e.t++;
      e.x += e.vx;
      e.vx = Math.trunc((e.vx * 94) / 100);
      if (!RULERS.has(e.kind)) drop(q, e, 8);
      continue;
    }
    if (!RULERS.has(e.kind) && Math.abs(e.x - x) > SCREEN * 1.6) {
      if (e.stray) enter(e, 'dead');
      continue;
    }
    e.t++;
    KINDS[e.kind](q, e);
  }
  q.foes = q.foes.filter((e) => e.state !== 'dead' || e.t < 90);
}
/** What runs by itself once it has been let go. */
export function hazards(q: Quest) {
  for (const h of q.hazards) {
    h.t++;
    if (h.kind === 'flame') {
      if (h.t > 8 && h.t < h.life - 12 && overlap([h.x - 560, h.y, h.x + 560, h.y + 620], heroBox(q)))
        harm(q, { damage: 42, dir: h.x < q.w.f[0].x ? 1 : -1 });
      continue;
    }
    if (h.kind === 'quill') {
      quill(q, h);
      continue;
    }
    if (h.kind === 'drop') {
      handful(q, h);
      continue;
    }
    if (h.kind === 'pitch') {
      const low = ground(q.level, h.x);
      h.x += h.vx;
      h.y += h.vy = (h.vy ?? 0) - 8;
      const met = overlap([h.x - 300, h.y - 300, h.x + 300, h.y + 300], heroBox(q)) && harm(q, { damage: 52, dir: h.vx >= 0 ? 1 : -1 });
      if (h.y > low + 200 && (!met || met === 'miss')) continue;
      h.life = 0;
      q.events.push({ type: 'splash', x: h.x, y: h.y });
      if (h.y <= low + 200 && low > ABYSS) flame(q, h.x);
      continue;
    }
    if (h.kind === 'cone') {
      const low = ground(q.level, h.x);
      if (h.t > 44) h.y = Math.max(low, h.y - 210);
      if (h.y === low) {
        h.life = 0;
        q.events.push({ type: 'crumble', x: h.x, y: low + 200 });
      }
      if (overlap([h.x - 480, h.y, h.x + 480, h.y + 900], heroBox(q))) harm(q, { damage: 74, dir: h.x < q.w.f[0].x ? 1 : -1, heavy: true });
      continue;
    }
    const s = h.vx > 0 ? 1 : -1,
      up = ground(q.level, h.x + s * 300, s);
    if (up > h.y + 900 || up < ABYSS) h.life = 0;
    h.x += h.vx;
    h.y = ground(q.level, h.x);
    const [half, tall] = h.kind === 'whirl' ? [430, 1250] : h.kind === 'surge' ? [460, 1750] : [420, 620];
    if (h.t > 6 && overlap([h.x - half, h.y, h.x + half, h.y + tall], heroBox(q)))
      harm(q, { damage: h.kind === 'surge' ? 104 : h.kind === 'whirl' ? 72 : 64, dir: s, heavy: true });
  }
  q.hazards = q.hazards.filter((h) => h.t < h.life);
}
