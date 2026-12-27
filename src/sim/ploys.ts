import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, U, type Fighter, type World } from './types';
import { FREE, STAGE } from './constants';
import { def, defends, moveOf, stageOf, waits } from './fighter';

/** Small plans made of the same buttons a person has. Which of them a beast likes is written in its temper. */

/** Towards the opponent and away from him, wherever he stands when the button is pressed. */
export const F = 1 << 12,
  B = 1 << 13;

export interface Sight {
  w: World;
  f: Fighter;
  e: Fighter;
  dist: number;
  /** how far the quick blow gets */
  reach: number;
  fwd: number;
  back: number;
  /** its own back, or the opponent's, is close to the edge */
  cornered: boolean;
  pinned: boolean;
  /** the opponent is behind his guard */
  shut: boolean;
  /** a knock of its own waits in the floor */
  trap: boolean;
  /** a knock of the opponent waits on the way to him */
  snare: boolean;
  /** nobody has touched anybody for a while, or the clock is against it */
  restless: boolean;
  roll(n: number): number;
}
export interface Step {
  b: number;
  n: number;
  /** ends the step early */
  till?: (s: Sight) => boolean;
  /** what comes next is decided only now */
  now?: (s: Sight) => Step[];
}
const hold = (b: number, n: number, till?: Step['till']): Step => ({ b, n, till }),
  hit = (b: number, rest = 1): Step[] => [hold(b, 2), hold(0, rest)],
  then = (now: Step['now']): Step => ({ b: 0, n: 0, now }),
  /** until the own blow is over */
  done = (n = 44): Step => hold(0, n, (s) => FREE.has(s.f.state));

/** Up to what distance a move touches the body of the opponent. */
export const span = (s: Pick<Sight, 'f' | 'e'>, id: string) => def(s.f).moves[id].box[2] + def(s.e).width / 2;
const within = (s: Sight, id: string, more = 0) => s.dist < span(s, id) + more;
const grounded = (s: Sight) => s.e.y === 0;
/** The opponent has missed: his blow is over and he cannot do anything yet. For how many ticks. */
export const open = (e: Fighter) => {
  const m = moveOf(e);
  return m && stageOf(m, e.t) === 2 ? m.startup + m.active + m.recovery - e.t : 0;
};
/** The strongest thing that still arrives in time. */
export function payback(s: Sight, ticks: number): Step[] | undefined {
  const { moves } = def(s.f),
    can = (id: string, more = 0) => moves[id].startup + 2 < ticks && within(s, id, more);
  if (!grounded(s)) return;
  if (can('heavy')) return hit(HEAVY);
  if (can('sweep')) return hit(D | HEAVY);
  if (can('light')) return hit(LIGHT);
  if (moves.rush.startup < 20 && can('rush', 900)) return hit(F | SPECIAL, 4);
}

type Make = (s: Sight) => Step[] | undefined | false;
const low: Make = () => [hold(D | LIGHT, 2), hold(D, 1)],
  crown: Make = (s) => within(s, 'crown', 60) && hit(B | HEAVY, 4),
  grab: Make = (s) =>
    grounded(s) && within(s, 'throw', 700) && [hold(F, 12, (n) => within(n, 'throw', -40)), hold(GUARD, 1), ...hit(GUARD | LIGHT, 3)];
const PLAN = {
  // within reach
  jab: () => hit(LIGHT),
  low,
  blow: (s) => within(s, 'heavy', 60) && hit(HEAVY),
  sweep: (s) => within(s, 'sweep', 60) && grounded(s) && hit(D | HEAVY),
  lift: (s) => within(s, 'lift', 60) && hit(F | HEAVY),
  crown,
  grab,
  // the elements
  shot: (s) =>
    !(def(s.e).ward && s.shut) && // it would only come back
    !s.f.shotCooldown &&
    !s.w.shots.some((x) => x.owner === s.w.f.indexOf(s.f) && !waits(x)) &&
    hit(SPECIAL, 5),
  rush: () => hit(F | SPECIAL, 4),
  rise: () => hit(D | SPECIAL, 4),
  trick: (s) => !def(s.f).moves.trick.projectile && !def(s.f).moves.trick.mirror && !def(s.f).moves.trick.den && hit(B | SPECIAL, 4),
  mirror: (s) => !!def(s.f).moves.trick.mirror && hit(B | SPECIAL, 6),
  /** Lies down to sleep in the middle of a fight. */
  den: (s) => !!def(s.f).moves.trick.den && [...hit(B | SPECIAL), done(70)],
  /** Leaves a knock in the floor and backs away from it. */
  trap: (s) => def(s.f).moves.trick.projectile?.speed === 0 && !s.trap && [...hit(B | SPECIAL), done(), hold(B, 12 + s.roll(10))],
  // on the way in
  stalk: (s) => [hold(F, 26 + s.roll(22), (n) => n.dist < n.reach * 0.96)],
  run: (s) => !s.snare && [hold(DASH | F, 2), hold(F, 12)],
  leap: (s) => [hold(U | s.fwd, 6), hold(0, 9), then((n) => (n.dist < 1700 ? hit(HEAVY, 3) : []))],
  lunge: (s) => !s.snare && [hold(DASH | F, 2), hold(F, 7), ...hit(F | HEAVY, 4)],
  /** Runs in and grabs whoever waits behind a guard. */
  seize: (s) =>
    !s.snare &&
    grounded(s) &&
    s.dist < 3000 && [hold(DASH | F, 2), hold(F, 16, (n) => n.f.t > 6 && within(n, 'throw', -60)), ...hit(GUARD | LIGHT, 3)],
  /** In, two quick ones, and out again before the answer. */
  sting: (s) =>
    !s.snare &&
    s.dist < 3000 && [
      hold(DASH | F, 2),
      hold(F, 16, (n) => n.f.t > 6 && n.dist < n.reach * 0.9),
      then((n) => {
        if (n.dist > n.reach) return [];
        const r = n.roll(100);
        return (n.shut && r < 22 && grab(n)) || [...(r < 72 && n.shut ? hit(D | LIGHT) : hit(LIGHT)), hold(0, 9, (m) => m.f.touched)];
      }),
      then((n) => (n.f.touched && n.e.state !== 'blockstun' ? [...hit(n.roll(2) ? LIGHT : HEAVY), hold(0, 9), ...hit(HEAVY)] : [])),
      done(),
      then((n) => (n.dist < 2100 && !n.cornered && n.e.state !== 'launched' && n.e.state !== 'down' ? hit(DASH | B, 10) : [])),
    ],
  /** Over the head, and at the back before he has turned round. */
  over: (s) =>
    s.dist < 1750 && [
      hold(U | s.fwd, 6),
      hold(0, 40, (n) => n.f.y === 0 && n.f.state !== 'prejump' && n.f.state !== 'air'),
      ...hit(s.roll(2) ? LIGHT : D | LIGHT),
    ],
  /** Up the edge of the ring at her back, off it, and down on whoever has driven her there. */
  spring: (s) =>
    !!def(s.f).kick &&
    s.cornered && [
      hold(U | B, 26, (n) => Math.abs(n.f.x) >= STAGE - 160 && n.f.y > 400),
      hold(0, 1),
      hold(U, 2),
      hold(0, 11),
      then((n) => (n.dist < 1700 ? hit(n.roll(3) ? HEAVY : SPECIAL, 3) : [])),
    ],
  // on the way out
  hop: (s) => !s.cornered && hit(DASH | B, 10),
  retreat: (s) => !s.cornered && [hold(B, 12 + s.roll(16), (n) => n.cornered)],
  // waiting
  /** Not a feather moves until somebody walks into the long blow. */
  still: (s) => [
    hold(0, 18 + s.roll(26), (n) => grounded(n) && within(n, 'heavy', -90)),
    then((n) => (within(n, 'heavy', -60) ? hit(HEAVY) : [])),
  ],
  shield: (s) => [hold(GUARD, 14 + s.roll(16))],
  /** Shows itself at the edge of his reach, steps out of the blow and answers it. */
  bait: (s) => [
    hold(F, 22, (n) => n.dist < span({ f: n.e, e: n.f }, 'heavy') + 80),
    hold(B, 13, (n) => n.cornered),
    then((n) => payback(n, open(n.e)) ?? []),
  ],
  /** Draws him over the knock in the floor. */
  lure: (s) => s.trap && !s.cornered && [hold(B, 24, (n) => n.dist > 3200 || n.cornered), hold(0, 8 + s.roll(14))],
  /** Stands over the fallen one and lets him choose badly. */
  loom: (s) => [
    hold(F, 34, (n) => n.dist < n.reach * 0.9),
    hold(GUARD, 60, (n) => n.e.state !== 'down' && n.e.state !== 'getup' && n.e.state !== 'launched'),
    then((n) => {
      const r = n.roll(100);
      return (r < 34 && grab(n)) || (r < 56 && low(n)) || (r < 72 && crown(n)) || hit(LIGHT);
    }),
  ],
} satisfies Record<string, Make>;
export type Ploy = keyof typeof PLAN;
export const PLOYS: Readonly<Record<Ploy, Make>> = PLAN;

const EDGE = STAGE - 1000;
/** What a beast sees of the fight at this tick. */
export function sight(w: World, me: 0 | 1, idle: number, roll: Sight['roll']): Sight {
  const f = w.f[me],
    e = w.f[1 - me],
    fwd = e.x > f.x ? R : L,
    dir = fwd === R ? 1 : -1,
    behind = f.hp / def(f).hp < e.hp / def(e).hp;
  return {
    w,
    f,
    e,
    fwd,
    back: fwd === R ? L : R,
    dist: Math.abs(e.x - f.x),
    reach: def(f).moves.light.box[2] + def(e).width / 2,
    cornered: -f.x * dir > EDGE,
    pinned: e.x * dir > EDGE,
    shut: defends(e),
    trap: w.shots.some((x) => x.owner === me && x.move === 'trick' && waits(x)),
    snare: w.shots.some((x) => x.owner !== me && x.move === 'trick' && waits(x) && (x.x - f.x) * dir > -300 && (e.x - x.x) * dir > -600),
    restless: idle > 260 || (behind && w.clock < 900),
    roll,
  };
}
