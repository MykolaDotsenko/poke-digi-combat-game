import type { Move, World } from './types';
import { BITE, COOL, HOT, PACK, STAGE, WHITE } from './constants';
import { def, rim } from './fighter';

/** What moves leave in the ring to strike by itself: late thunder, fire on the track, a flock, a pack. */

/** Where things that run may still be: the ring is as wide for the giant as for everybody, the open country has no end. */
const far = (w: World) => (w.open ? rim(w) : STAGE);
/** Late thunder: a cloud over the opponent, which stops a moment before it lets go. Whoever steps aside then is not hit. */
export function cloud(w: World, by: 0 | 1, x: number, wait: number, damage: number, lock?: number) {
  w.shots.push({
    owner: by,
    x,
    y: 1000,
    vx: 0,
    vy: 0,
    r: 260,
    life: wait + 3,
    damage,
    element: def(w.f[by]).element,
    move: 'thunder',
    hits: 1,
    wait,
    lock,
  });
  w.events.push({ type: 'cloud', by, x, y: 0 });
}
/** A fire under the hoofs. It takes a moment to rise, burns whoever stands in it once, and goes out by itself. */
export function kindle(w: World, by: 0 | 1, x: number, [, life, damage]: NonNullable<Move['trail']>) {
  if (Math.abs(x) > far(w) + 300) return;
  w.shots.push({
    owner: by,
    x,
    y: 150,
    vx: 0,
    vy: 0,
    r: 290,
    life: life + 12,
    damage,
    element: def(w.f[by]).element,
    move: 'blaze',
    hits: 1,
    wait: 12,
  });
  w.events.push({ type: 'kindle', by, x, y: 0 });
}
/** One more of the flock: it starts behind her back and leaves at the other end. The last one is the ram, and it does not go round anybody. */
export function drive(w: World, by: 0 | 1, k: number, [many, , damage]: NonNullable<Move['flock']>) {
  const a = w.f[by],
    ram = k === many - 1,
    x = Math.max(-far(w) - 800, Math.min(far(w) + 800, a.x - a.facing * 1900));
  w.shots.push({
    owner: by,
    x,
    y: ram ? 700 : 560,
    vx: a.facing * (ram ? 176 : 158 + (k % 3) * 8),
    vy: 0,
    r: ram ? 560 : 440,
    life: 90,
    damage: ram ? damage * 2 : damage,
    element: def(a).element,
    move: ram ? 'ram' : 'flock',
    hits: 1,
    wait: 0,
  });
  w.events.push({ type: 'ewe', by, x, y: 0 });
}
/** He has howled, and they have heard. */
export function howl(w: World, i: 0 | 1, n: number) {
  const f = w.f[i];
  f.pack = Math.max(f.pack, n);
  f.packT = PACK;
  w.events.push({ type: 'howl', by: i, x: f.x, y: f.y + 1900, n });
}
/** Somebody else's teeth, a moment after his own blow. One at a time. */
export function snatch(w: World, by: 0 | 1, x: number, y: number) {
  const a = w.f[by];
  if (!a.pack || w.shots.some((s) => s.owner === by && s.move === 'nip')) return;
  if (!--a.pack) a.packT = 0;
  w.shots.push({
    owner: by,
    x,
    y: Math.max(300, y),
    vx: 0,
    vy: 0,
    r: 520,
    life: BITE + 3,
    damage: BITTEN.damage,
    element: def(a).element,
    move: 'nip',
    hits: 1,
    wait: BITE,
  });
  w.events.push({ type: 'bite', by, x, y, n: a.pack });
}
/** The hunt: one from behind him, the next from behind the opponent, and so on. */
export function chase(w: World, by: 0 | 1, k: number, [, , damage]: NonNullable<Move['hunt']>) {
  const a = w.f[by],
    v = w.f[1 - by],
    way = (k % 2 ? -a.facing : a.facing) as 1 | -1,
    from = k % 2 ? v.x : a.x,
    x = Math.max(-far(w) - 800, Math.min(far(w) + 800, from - way * 1900));
  w.shots.push({
    owner: by,
    x,
    y: 560,
    vx: way * (170 + (k % 3) * 8),
    vy: 0,
    r: 430,
    life: 60,
    damage,
    element: def(a).element,
    move: 'hound',
    hits: 1,
    wait: 0,
  });
  w.events.push({ type: 'hound', by, x, y: 0, n: k });
}
/** A blow on the guard of the smith, or his own on the anvil: the hammer is hotter for it. */
export function stoke(w: World, i: 0 | 1, n: number) {
  const f = w.f[i];
  if (!def(f).anvil || f.state === 'ko') return;
  f.heatT = COOL;
  if (f.heat >= HOT) return;
  f.heat = Math.min(HOT, f.heat + n);
  w.events.push({ type: 'heat', by: i, x: f.x, y: f.y + 1300, n: f.heat });
}
/** The heavy blow that touches somebody gives the heat back: more damage for every layer, and a white-hot one throws whoever it meets. */
export function vent(w: World, i: 0 | 1, m: Move, x: number, y: number): Move {
  const f = w.f[i];
  if (!f.heat || !m.heavy || m.cost || m.multi || m.id === 'finale' || m.id === 'throw') return m;
  const n = f.heat;
  f.heat = f.heatT = 0;
  w.events.push({ type: 'vent', by: i, x, y, n });
  return {
    ...m,
    damage: Math.trunc((m.damage * (100 + WHITE * n)) / 100),
    hitstop: m.hitstop + n,
    blockstun: m.blockstun + n,
    push: m.push + 8 * n,
    launch: m.launch ?? (n === HOT ? [70, 140] : undefined),
  };
}
/** Whatever has knocked at the den: he takes a little of it, and remembers all of it. */
export function doze(w: World, i: 0 | 1, m: Move, damage: number, x: number, y: number) {
  const f = w.f[i],
    [share, most] = m.den!;
  f.hp = Math.max(1, f.hp - Math.trunc((damage * share) / 100));
  f.lair = Math.min(most, f.lair + damage);
  w.events.push({ type: 'doze', by: i, x, y, n: f.lair });
}
/** The blow he wakes with: everything saved is in it, and it throws the farther, the more there was. */
export function heave(w: World, i: 0 | 1, m: Move): Move {
  const f = w.f[i],
    n = f.lair;
  if (!m.rouse || !n) return m;
  f.lair = 0;
  return {
    ...m,
    damage: m.damage + n,
    hitstop: m.hitstop + Math.trunc(n / 24),
    push: m.push + Math.trunc(n / 4),
    blockstun: m.blockstun + 4,
  };
}
const FLOCK: Move = {
  id: 'flock',
  startup: 1,
  active: 1,
  recovery: 1,
  damage: 24,
  hitstun: 22,
  blockstun: 12,
  push: 10,
  level: 'mid',
  box: [0, 0, 0, 0],
  hitstop: 3,
};
const RAM: Move = { ...FLOCK, id: 'ram', damage: 50, hitstun: 30, blockstun: 18, push: 80, hitstop: 13, launch: [104, 150] };
const HOUND: Move = { ...FLOCK, id: 'hound', hitstun: 26, blockstun: 15, push: 6 };
export const BITTEN: Move = { ...FLOCK, id: 'nip', damage: 22, hitstun: 19, blockstun: 10, push: 8, hitstop: 4 };
/** Blows that do not come from the body itself: they neither count as heavy nor break a guard. */
export const MILD = new Set(['echo', 'thunder', 'blaze', 'flock', 'nip', 'hound']);
/** The flock: nothing of it can be thrown back, and nobody stops it. */
export const LOOSE: Record<string, Move> = { flock: FLOCK, ram: RAM, hound: HOUND };
export const BLAZE: Move = {
  id: 'blaze',
  startup: 1,
  active: 1,
  recovery: 1,
  damage: 14,
  hitstun: 13,
  blockstun: 8,
  push: 14,
  level: 'mid',
  box: [0, 0, 0, 0],
  hitstop: 3,
};
export const THUNDER: Move = {
  id: 'thunder',
  startup: 1,
  active: 1,
  recovery: 1,
  damage: 40,
  hitstun: 24,
  blockstun: 11,
  push: 16,
  level: 'mid',
  box: [0, 0, 0, 0],
  hitstop: 7,
};
