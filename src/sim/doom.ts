import { GUARD, L, R, SURGE, type Fighter, type World } from './types';
import { BEASTS } from '../cast';
import { FREE, STAGE } from './constants';
import { control } from './control';
import { advance } from './advance';
import { separate } from './scene';
import { set } from './state';

/**
 * The sentence. When the last round is won, the beaten one gets up once more and sways on its feet, and the winner has a few
 * seconds to choose: the sentence of its own (`SURGE`), or mercy (`GUARD`, or simply waiting). Nobody dies of a sentence:
 * a beast of Kodria falls apart into sparks, and the sparks find their way home. How it looks is told in src/cast/<name>/doom.ts.
 */

/** What is heard at a cue of a sentence. */
export const TOLLS = ['gather', 'turn', 'crack', 'strike', 'burst', 'bell', 'howl', 'wind', 'glow', 'clang', 'wind up', 'home'] as const;
export type Toll = (typeof TOLLS)[number];
export interface Doom {
  /** as the call names it */ name: string;
  /** ticks of the scene, counted from the moment the winner has come up */ time: number;
  /** how far from the other one the winner stands, mm */ gap: number;
  beats: readonly (readonly [at: number, what: Toll])[];
}
export interface Judgement {
  /** `off`: nothing to judge yet. `fall`: it lies and gets up. `offer`: the winner chooses. */
  stage: 'off' | 'fall' | 'offer' | 'play' | 'done' | 'spared';
  t: number;
  by: 0 | 1;
  /** ticks the winner needs to come up before the scene begins */ come: number;
  /** where the winner and the other one start and stop, mm */ from: readonly [number, number];
  to: readonly [number, number];
}
export const judgement = (): Judgement => ({ stage: 'off', t: 0, by: 0, come: 0, from: [0, 0], to: [0, 0] });

/** Ticks to choose in, and how long the fallen one lies first. */
export const OFFER = 330,
  LIES = 62;
/** Whoever still hammers the buttons after the last blow has not chosen anything yet. */
const DEAF = 26,
  /** mm per tick on the way there */ STEP = 34,
  /** something has gone wrong with the getting up: then without a sentence */ LATEST = 420,
  /** both stay this far from the edge, mm */ ROOM = 500;
const smooth = (u: number) => u * u * (3 - 2 * u);

/** Is there a choice or a sentence going on? */
export const judging = (w: World) => !!w.doom && ['fall', 'offer', 'play'].includes(w.doom.stage);
/** Tick of the scene itself; below zero while the winner is on its way, -1000 when there is none. */
export const doomed = (w: World) => (w.doom?.stage === 'play' ? w.doom.t - w.doom.come : -1000);

/** The last blow of the match has fallen. */
export function accuse(w: World) {
  const d = w.doom;
  if (!d || w.winner < 0 || w.f[1 - w.winner].hp > 0 || w.f[w.winner].rounds < w.wins || !BEASTS[w.f[w.winner].char].doom) return;
  Object.assign(d, { stage: 'fall', t: 0, by: w.winner });
}
/** Nothing that was left over from the fight may disturb the scene. */
function clean(f: Fighter) {
  Object.assign(f, { rime: 0, rimeT: 0, tied: 0, gum: 0, drowse: 0, pack: 0, packT: 0, heat: 0, heatT: 0, combo: 0, comboDamage: 0 });
  Object.assign(f, { bufT: 0, queue: [], path: '', move: '', vx: 0, vy: 0, y: 0 });
}
function begin(w: World) {
  const d = w.doom!,
    { by } = d,
    a = w.f[by],
    v = w.f[1 - by],
    gap = BEASTS[a.char].doom!.gap,
    side = Math.sign(a.x - v.x) || -a.facing,
    edge = STAGE - ROOM,
    clamp = (x: number) => Math.max(-edge, Math.min(edge, x)),
    // the beaten one makes room if there is none behind the winner
    there = clamp(clamp(v.x) + side * gap),
    here = there - side * gap;
  clean(a);
  clean(v);
  Object.assign(d, {
    stage: 'play',
    t: 0,
    from: [a.x, v.x],
    to: [there, here],
    come: Math.max(16, Math.min(80, Math.round(Math.max(Math.abs(there - a.x), Math.abs(here - v.x)) / STEP) + 10)),
  });
  set(a, 'idle');
  set(v, 'idle');
  w.events.push({ type: 'doom', by });
}
function spare(w: World) {
  const d = w.doom!,
    v = w.f[1 - d.by];
  d.stage = 'spared';
  set(v, 'ko');
  v.vx = -v.facing * 14;
  v.vy = 44;
  v.y = 1;
  w.events.push({ type: 'spare', by: d.by });
}
/** One tick between the last blow and the end of the match. The clock of the phase waits meanwhile. */
export function judge(w: World, input: number) {
  const d = w.doom!,
    { by } = d,
    a = w.f[by],
    v = w.f[1 - by],
    other = (1 - by) as 0 | 1;
  d.t++;
  w.phaseT = Math.min(w.phaseT, 40);
  w.shots = [];
  // no form burns out while somebody is being judged
  for (const f of w.f) if (f.surge && !f.mods.fixed) f.surge++;
  if (d.stage === 'play') {
    const t = d.t - d.come,
      u = smooth(Math.min(1, d.t / d.come)),
      toward = Math.sign(d.to[1] - d.to[0]) as 1 | -1;
    for (const [n, f] of [a, v].entries()) {
      const x = Math.round(d.from[n] + (d.to[n] - d.from[n]) * u),
        way = x - f.x;
      f.t++;
      f.facing = n ? (-toward as 1 | -1) : toward;
      const s = Math.abs(way) < 4 ? 'idle' : way * f.facing > 0 ? 'walk' : 'back';
      if (f.state !== s) set(f, s);
      f.vx = s === 'idle' ? 0 : way;
      f.x = x;
    }
    const { time, beats } = BEASTS[a.char].doom!;
    for (const [at, what] of beats) if (at === t) w.events.push({ type: 'toll', by, id: what, x: v.x, y: 1000 });
    if (t < time) return;
    d.stage = 'done';
    set(v, 'ko');
    set(a, 'idle');
    // the winner has already stood there long enough
    w.phaseT = 70;
    w.events.push({ type: 'doomed', by });
    return;
  }
  const chooses = d.stage === 'offer',
    pressed = input & ~a.prev;
  control(w, by, chooses ? input & (L | R) : 0);
  a.prev = input;
  advance(w, by);
  if (chooses) {
    v.t++;
    v.facing = a.x >= v.x ? 1 : -1;
  } else advance(w, other);
  separate(w);
  if (chooses) {
    if (d.t > DEAF && pressed & GUARD) spare(w);
    else if (d.t > DEAF && pressed & SURGE && FREE.has(a.state)) begin(w);
    else if (d.t >= OFFER) spare(w);
    return;
  }
  if (v.state === 'ko' && v.y === 0 && d.t >= LIES && a.y === 0) set(v, 'getup');
  else if (v.state === 'idle' && a.y === 0) {
    clean(v);
    // it stands, and that is all it can do
    set(v, 'hit');
    v.stun = 1e6;
    d.stage = 'offer';
    d.t = 0;
    w.events.push({ type: 'judge', by });
  } else if (d.t > LATEST) spare(w);
}
