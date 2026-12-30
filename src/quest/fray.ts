import { FORM_POWER, FREE, METER, PARRY } from '../sim/constants';
import { BITTEN, LOOSE, THUNDER, doze, snatch } from '../sim/calls';
import { def, denned, hurtbox, invulnerable, maxHp, moveOf, overlap, rage, stageOf } from '../sim/fighter';
import { set } from '../sim/state';
import type { Move } from '../sim/types';
import { GIFTS } from './heroes';
import { buried, ground } from './land';
import type { Foe, FoeKind, Quest } from './types';

/** Who strikes whom out here. */

/** Half the width and the height of everybody who can be struck. */
export const SIZE: Record<FoeKind, readonly [half: number, tall: number]> = {
  roller: [520, 1000],
  straw: [420, 2100],
  magpie: [460, 620],
  mound: [820, 1500],
  lady: [480, 2300],
  stump: [520, 900],
  wisp: [380, 700],
  weaver: [560, 800],
  boar: [820, 1300],
  leshy: [820, 3600],
  cinder: [400, 820],
  kite: [480, 700],
  warden: [560, 2250],
  toad: [640, 1050],
  serpent: [820, 1350],
  umbra: [560, 1150],
  mare: [560, 1000],
  moth: [440, 700],
  hand: [480, 1700],
  shadow: [1000, 1900],
  hoop: [560, 1150],
  sere: [460, 1900],
  raven: [520, 700],
  doused: [520, 900],
  cloak: [760, 2500],
  crab: [620, 1050],
  diver: [480, 800],
  jelly: [520, 1000],
  wrack: [500, 1450],
  eel: [420, 1300],
  vyr: [900, 2900],
};
/** Those one meets only once, at the end. */
export const RULERS: ReadonlySet<FoeKind> = new Set<FoeKind>(['lady', 'leshy', 'serpent', 'shadow', 'cloak', 'vyr']);
/** Those who fly fall slowly. */
const WINGED = new Set<FoeKind>(['magpie', 'wisp', 'weaver', 'kite', 'moth', 'raven', 'diver', 'jelly', 'eel']);
const SMALL = new Set<Foe['state']>(['hide', 'found']);
export const HP: Record<FoeKind, number> = {
  roller: 30,
  straw: 210,
  magpie: 60,
  mound: 340,
  lady: 2300,
  stump: 150,
  wisp: 40,
  weaver: 120,
  boar: 300,
  leshy: 2500,
  cinder: 60,
  kite: 80,
  warden: 280,
  toad: 140,
  serpent: 2700,
  umbra: 150,
  mare: 170,
  moth: 50,
  hand: 190,
  shadow: 2800,
  hoop: 170,
  sere: 90,
  raven: 90,
  doused: 90,
  cloak: 3000,
  crab: 180,
  diver: 90,
  jelly: 80,
  wrack: 120,
  eel: 40,
  vyr: 3100,
};
export const boxOf = (e: Foe): [number, number, number, number] => {
  const [half, tall] = e.kind === 'leshy' && SMALL.has(e.state) ? [440, 1350] : SIZE[e.kind];
  return [e.x - half, e.y, e.x + half, e.y + tall];
};
export const enter = (e: Foe, s: Foe['state']) => {
  e.state = s;
  e.t = 0;
};
/** When the great one can be reached: while he is of one's own size nearly always, later only when his hand or his face is down here. */
/** Is there only a puddle where the wet one is? */
export const soaked = (e: Foe) => e.state === 'sleep' || e.state === 'sink' || e.state === 'roam';
const open = (e: Foe) =>
  (e.head ?? 0) < 2 ? !['sleep', 'wake', 'swap', 'kneel'].includes(e.state) : ['rest', 'choke', 'strike', 'inhale'].includes(e.state);
/** The hero in the measures of the level. */
export const heroBox = (q: Quest) => {
  const [a, b, c, d] = hurtbox(q.w.f[0]);
  return [a, b + q.floor, c, d + q.floor] as [number, number, number, number];
};
const say = (q: Quest, type: 'hurt' | 'fell' | 'warn' | 'deed' | 'clank', e: Foe, dir = 0, heavy = false) =>
  q.events.push({ type, kind: e.kind, id: e.id, x: e.x, y: e.y + (SIZE[e.kind][1] >> 1), dir, heavy });
export const warn = (q: Quest, e: Foe) => say(q, 'warn', e, e.face);
export const deed = (q: Quest, e: Foe) => say(q, 'deed', e, e.face);

export interface Harm {
  damage: number;
  /** comes from the left (1) or from the right (-1) */ dir: 1 | -1;
  heavy?: boolean;
  /** light and heat ask no guard and throw nobody back */ burn?: boolean;
}
/** Something touches the hero. */
export function harm(q: Quest, given: Harm): 'miss' | 'block' | 'parry' | 'hit' {
  const { w } = q,
    f = w.f[0],
    g = GIFTS[q.hero],
    h = { ...given, damage: Math.trunc((given.damage * (given.burn ? g.heat : g.hurt) * (q.level.tough ?? 100)) / 1e4) };
  if (q.phase !== 'play' || f.state === 'ko' || f.hp <= 0) return 'miss';
  if (h.burn && !h.damage) return 'miss';
  if (g.slip && f.state === 'dash') return 'miss';
  if (!h.burn && (q.safe > 0 || invulnerable(f) || w.freeze > 0)) return 'miss';
  const x = f.x - h.dir * 260,
    y = f.y + 1200;
  if (!h.burn && (f.state === 'guard' || f.state === 'blockstun') && f.facing === -h.dir) {
    if (f.state === 'guard' && f.raised <= PARRY) {
      set(f, 'idle');
      f.raised = 99;
      f.meter = Math.min(METER, f.meter + 90);
      w.hitstop = 12;
      q.safe = 24;
      w.events.push({ type: 'parry', by: 0, x, y });
      return 'parry';
    }
    f.hp = Math.max(1, f.hp - Math.trunc(h.damage / 8));
    set(f, 'blockstun');
    f.stun = 12;
    f.vx = h.dir * 60;
    w.hitstop = 5;
    w.events.push({ type: 'block', by: 1, x, y });
    return 'block';
  }
  const den = h.burn ? undefined : denned(f);
  if (den) {
    doze(w, 0, den, h.damage, x, y);
    q.safe = 16;
    w.hitstop = 5;
    return 'block';
  }
  // the crowd may bring him to his knees, not farther: something in him answers first
  f.hp = Math.max(q.crowd ? 1 : 0, f.hp - h.damage);
  f.meter = Math.min(METER, f.meter + (h.damage >> 1));
  if (h.burn && f.hp > 0) {
    q.events.push({ type: 'sweat', x: f.x, y: q.floor + f.y + 1500 });
    return 'hit';
  }
  f.facing = q.look = -h.dir as 1 | -1;
  f.combo = 1;
  q.pace = 0;
  if (f.hp === 0 || h.heavy || f.y > 0) {
    set(f, f.hp ? 'launched' : 'ko');
    f.vx = h.dir * (h.heavy ? 70 : 46);
    f.vy = h.heavy ? 104 : 76;
    f.y = Math.max(1, f.y);
  } else {
    set(f, 'hit');
    f.stun = 17;
    f.vx = h.dir * 54;
  }
  q.safe = f.hp ? 84 : 0;
  w.hitstop = Math.max(w.hitstop, h.heavy ? 10 : 7);
  w.events.push({
    type: 'hit',
    by: 1,
    x,
    y,
    heavy: !!h.heavy,
    damage: h.damage,
    element: 'sun',
    special: false,
    dir: h.dir,
    counter: false,
  });
  if (!f.hp) w.events.push({ type: 'ko' });
  return 'hit';
}

/** A blow of the hero reaches somebody. Answers whether it counts as a touch. */
export function wound(q: Quest, e: Foe, m: Move, damage: number, x: number, y: number, dir: 1 | -1, shot = false) {
  const { w } = q,
    f = w.f[0],
    heavy = !!m.heavy || (GIFTS[q.hero].weighty && !shot);
  if (e.state === 'dead') return false;
  if (e.kind === 'lady' && ['rise', 'blaze', 'sink', 'ask'].includes(e.state)) return false;
  if (e.kind === 'leshy' && ['sleep', 'sink', 'hide', 'grow', 'kneel'].includes(e.state)) return false;
  if (e.kind === 'serpent' && ['sleep', 'wake', 'swap', 'kneel'].includes(e.state)) return false;
  if (e.kind === 'shadow' && ['sleep', 'wake', 'swap', 'kneel'].includes(e.state)) return false;
  if (e.kind === 'cloak' && !open(e)) return false;
  if (e.kind === 'vyr' && ['sleep', 'wake', 'swap', 'kneel'].includes(e.state)) return false;
  if (e.kind === 'wrack' && soaked(e)) return false;
  if (e.kind === 'eel' && e.state !== 'strike') return false;
  if (e.kind === 'doused' && e.state === 'blaze') return false; // nobody strikes a friend
  if (e.kind === 'sere' && e.state === 'sink' && !heavy) return false; // a heap of leaves is a heap of leaves
  if (e.kind === 'hand' && buried(e)) return false;
  // in the dark a shadow is only a place without light
  if (e.kind === 'umbra' && !q.echo) {
    e.hurt = 14;
    q.events.push({ type: 'smoke', x: e.x, y: e.y + 700 });
    return false;
  }
  e.hurt = shot ? 14 : 9;
  if (e.kind === 'cinder') {
    // nobody breaks a coal; one sends it to somebody else
    enter(e, 'reel');
    e.face = dir;
    e.vx = dir * (heavy ? 150 : 105);
    e.vy = m.launch ? 120 : 66;
    say(q, 'hurt', e, dir, heavy);
    w.hitstop = Math.max(w.hitstop, 5);
    return true;
  }
  // a jug is a jug; but it can be turned over
  if (e.kind === 'crab' && !['rest', 'reel'].includes(e.state) && dir === -e.face) {
    say(q, heavy ? 'hurt' : 'clank', e, dir, heavy);
    w.hitstop = Math.max(w.hitstop, 6);
    if (heavy) {
      enter(e, 'rest');
      e.n = 1;
      e.vx = dir * 46;
      e.vy = 74;
    } else if (!shot) f.vx = -dir * 70;
    return true;
  }
  // whoever puts his hand into a lamp
  if (e.kind === 'jelly' && e.state === 'blaze' && !shot) {
    say(q, 'clank', e, dir);
    harm(q, { damage: 40, dir: -dir as 1 | -1 });
    return true;
  }
  // The iron door stops everything. Weight pushes it aside, and then there is somebody behind it.
  if (e.kind === 'warden' && (e.state === 'roam' || e.state === 'aim' || e.state === 'sleep') && dir === -e.face) {
    say(q, 'clank', e, dir, heavy);
    w.hitstop = Math.max(w.hitstop, 6);
    if (heavy) {
      enter(e, 'rest');
      e.vx = dir * 40;
    } else if (!shot) f.vx = -dir * 80;
    return true;
  }
  if (e.kind === 'lady' && e.stray) {
    // nothing but hot air
    enter(e, 'dead');
    q.events.push({ type: 'burst', x: e.x, y: e.y + 1200 });
    w.hitstop = Math.max(w.hitstop, 4);
    return true;
  }
  // a wheel that rolls throws off everything that has no weight
  if (e.kind === 'hoop' && e.state === 'strike' && !heavy) {
    say(q, 'clank', e, dir);
    w.hitstop = Math.max(w.hitstop, 5);
    if (!shot) f.vx = -dir * 70;
    return true;
  }
  // The mound keeps its shield towards him: only weight goes through it, or whoever comes from behind.
  if (e.kind === 'mound' && !['rest', 'reel'].includes(e.state) && dir === -e.face && !heavy) {
    say(q, 'clank', e, dir);
    w.hitstop = Math.max(w.hitstop, 5);
    f.vx = -dir * 70;
    return true;
  }
  let dmg = Math.trunc((damage * (100 + rage(f))) / 100);
  if (f.form > 0) dmg = Math.trunc((dmg * FORM_POWER[f.form as 1 | 2]) / 100);
  const ruler = RULERS.has(e.kind),
    tired = ruler && (e.state === 'rest' || e.state === 'found' || e.state === 'choke');
  // as tall as a pine he hardly feels a wolf at his ankles
  if (e.kind === 'leshy' && !tired) dmg = dmg >> 1;
  // scales are thin only where he breathes
  if (e.kind === 'serpent' && !tired) dmg = (dmg * 3) >> 2;
  // it has a body only as long as somebody howls
  if (e.kind === 'shadow' && !tired && !q.echo) dmg = dmg >> 1;
  // without a fire there is hardly anything of him to strike
  if (e.kind === 'cloak' && !tired && !q.hearth?.lit) dmg = Math.trunc(dmg / 3);
  // a wave closes over a blow; when he is out of breath he is only an old man
  if (e.kind === 'vyr' && !tired) dmg = (dmg * 3) >> 2;
  if (tired) dmg = Math.trunc((dmg * 5) / 4);
  e.hp = Math.max(0, e.hp - dmg);
  f.meter = Math.min(METER, f.meter + 12 + (dmg >> 2));
  w.hitstop = Math.max(w.hitstop, Math.min(10, m.hitstop));
  w.events.push({
    type: 'hit',
    by: 0,
    x,
    y: y - q.floor,
    heavy: heavy && !shot,
    damage: dmg,
    element: 'pack',
    special: false,
    dir,
    counter: false,
  });
  say(q, 'hurt', e, dir, heavy);
  if (!ruler && f.pack && !shot) snatch(w, 0, e.x, y - q.floor);
  if (e.kind === 'leshy' || e.kind === 'serpent' || e.kind === 'shadow' || e.kind === 'cloak' || e.kind === 'vyr') return true;
  if (e.kind === 'lady') {
    if (e.hp === 0) return true;
    // she gives way only to weight, and not in the middle of what she does
    if (heavy && (e.state === 'drift' || tired)) e.vx = dir * 30;
    return true;
  }
  if (e.kind === 'doused' && e.hp === 0) {
    enter(e, 'blaze');
    e.n = 220;
    q.purse += 3;
    q.events.push({ type: 'warm', x: e.x, y: e.y + 500 });
    return true;
  }
  if (e.kind === 'sere' && e.hp === 0 && !heavy && !shot) {
    // he only falls apart
    enter(e, 'sink');
    e.hp = e.max >> 1;
    q.events.push({ type: 'heap', x: e.x, y: e.y + 400 });
    return true;
  }
  if (e.hp === 0) {
    enter(e, 'dead');
    e.vx = dir * (heavy ? 95 : 50);
    e.vy = WINGED.has(e.kind) ? 20 : 90;
    say(q, 'fell', e, dir, heavy);
    q.purse += e.loot;
    e.loot = 0;
    f.hp = Math.min(maxHp(f), f.hp + (e.kind === 'mound' || e.kind === 'warden' ? 60 : 20));
  } else if ((e.kind !== 'mound' && e.kind !== 'boar') || heavy) {
    const busy = (e.kind === 'mound' || e.kind === 'boar') && e.state === 'strike';
    if (!busy) {
      enter(e, 'reel');
      if (e.kind !== 'weaver' && e.kind !== 'wisp') e.n = heavy ? 30 : 17;
      e.vx = dir * (e.kind === 'mound' ? 26 : heavy ? 78 : 40);
      if (e.kind === 'hand') e.vx = 0;
      else if (e.kind !== 'magpie' && (m.launch || heavy)) e.vy = e.kind === 'mound' ? 0 : 54;
      if (e.kind === 'magpie') e.vy = -30;
    }
  }
  return true;
}
/** Everybody the arm of the hero reaches in this tick. */
export function blows(q: Quest) {
  const f = q.w.f[0],
    own = moveOf(f),
    // everything he has slept through goes to everybody around
    m = own?.rouse && f.lair ? { ...own, damage: own.damage + f.lair } : own;
  for (const e of q.foes) if (e.hurt) e.hurt--;
  if (!m || m.projectile || stageOf(m, f.t) !== 1 || !m.box[2]) return null;
  const y = q.floor + f.y,
    b = m.box,
    // out here nobody stands at arm's length by himself: every blow reaches a little farther,
    // and a little lower: half of those who live here are no higher than his waist
    box: [number, number, number, number] =
      f.facing > 0
        ? [f.x + Math.min(0, b[0]) - 200, y + b[1] - 420, f.x + b[2] + 220, y + b[3]]
        : [f.x - b[2] - 220, y + b[1] - 420, f.x - Math.min(0, b[0]) + 200, y + b[3]];
  for (const e of q.foes) {
    if (e.hurt || e.state === 'dead') continue;
    const h = boxOf(e);
    if (h[3] - h[1] < 1600 && !RULERS.has(e.kind)) h[3] += 260; // low things are met by every blow
    if (!overlap(box, h)) continue;
    const x = (Math.max(box[0], h[0]) + Math.min(box[2], h[2])) >> 1,
      at = (Math.max(box[1], h[1]) + Math.min(box[3], h[3])) >> 1;
    if (!wound(q, e, m, m.damage, x, at, f.facing)) continue;
    f.touched = true;
    f.lastHit = f.t;
    e.hurt = m.active + 4;
  }
  return box;
}
/** The pack runs over hill and dale; whatever it meets, it bites. */
export function runners(q: Quest) {
  const { w } = q,
    keep: typeof w.shots = [];
  for (const s of w.shots) {
    if (s.wait > 0) s.wait--;
    s.x += s.vx;
    s.y -= s.vy;
    s.life--;
    const live = q.foes.filter((e) => e.state !== 'dead');
    if (s.move === 'nip') {
      if (s.wait) {
        keep.push(s);
        continue;
      }
      const near = live.filter((e) => Math.abs(e.x - s.x) < 1500).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
      if (near) wound(q, near, BITTEN, BITTEN.damage, near.x, near.y + 900, near.x >= w.f[0].x ? 1 : -1, true);
      continue;
    }
    if (s.move === 'thunder') {
      // a cloud that has stopped lets go of its bolt, from the sky to the ground
      if (s.wait) {
        keep.push(s);
        continue;
      }
      const at = ground(q.level, s.x);
      w.events.push({ type: 'thunder', by: 0, x: s.x, y: at < -5000 ? 0 : at - q.floor });
      for (const e of live)
        if (!e.hurt && Math.abs(e.x - s.x) < s.r + SIZE[e.kind][0] && Math.abs(e.y - q.floor) < 5000)
          wound(q, e, THUNDER, s.damage, e.x, e.y + 900, e.x >= w.f[0].x ? 1 : -1, true);
      continue;
    }
    if (s.vx && !s.vy) s.y = ground(q.level, s.x) + 540 - q.floor;
    if (s.life <= 0 || s.y < -4000) {
      w.events.push({ type: 'shotEnd', by: 0, x: s.x, y: s.y });
      continue;
    }
    const y = s.y + q.floor;
    let met = false;
    for (const e of live) {
      if (e.hurt || !overlap([s.x - s.r, y - s.r, s.x + s.r, y + s.r + 300], boxOf(e))) continue;
      const m = LOOSE[s.move] ?? def(w.f[0]).moves[s.move] ?? def(w.f[0]).moves.shot;
      met = wound(q, e, m, s.damage, e.x, Math.max(e.y + 300, y), s.vx >= 0 ? 1 : -1, true) || met;
    }
    if (met && s.move !== 'hound') {
      w.events.push({ type: 'shotEnd', by: 0, x: s.x, y: s.y });
      continue;
    }
    if (s.vy && y < ground(q.level, s.x)) {
      w.events.push({ type: 'shotEnd', by: 0, x: s.x, y: s.y });
      continue;
    }
    keep.push(s);
  }
  w.shots = keep;
}
/** Is he calm enough to listen to somebody? */
export const stands = (q: Quest) => q.w.f[0].y === 0 && (FREE.has(q.w.f[0].state) || q.w.f[0].state === 'dash');
