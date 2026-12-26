import type { Move, World } from './types';
import { STAGE } from './constants';
import { def } from './fighter';

/** What moves leave in the ring to strike by itself: late thunder, fire on the track, a flock. */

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
  if (Math.abs(x) > STAGE + 300) return;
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
    x = Math.max(-STAGE - 800, Math.min(STAGE + 800, a.x - a.facing * 1900));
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
/** Blows that do not come from the body itself: they neither count as heavy nor break a guard. */
export const MILD = new Set(['echo', 'thunder', 'blaze', 'flock']);
/** The flock: nothing of it can be thrown back, and nobody stops it. */
export const LOOSE: Record<string, Move> = { flock: FLOCK, ram: RAM };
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
