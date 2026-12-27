import { uniform } from 'three/tsl';

/** What the legend turns while it is told: the film moves these numbers, the set only shows them. */
type N = any;
export const DIALS = [
  /** the white stone comes up out of the sea, 0..1 */ 'stone',
  /** the Oak grows, 0..1 */ 'oak',
  /** its three worlds wake: under the roots, round the trunk, in the crown, 0..3 */ 'worlds',
  /** 0 = the night before names, 1 = the first morning */ 'day',
  /** the round place in front of the tree, where somebody can stand */ 'floor',
  /** the First Fire and the seats round it */ 'fire',
  /** the door of Vyrii: 1 = open, 0 = shut; below zero there is none */ 'door',
  /** cables wound round the tree */ 'wires',
  /** it sleeps and dreams of Kodria */ 'dream',
  /** the sky of the dream breaks */ 'crack',
  /** something stirs under the roots */ 'acorn',
  /** the beast in the stars: how much of it can be seen */ 'beast',
  /** and the second one, who came to quarrel with it */ 'rival',
  /** rain and wind over the sea */ 'storm',
  /** the serpent comes up out of the sea, 0..1 */ 'snake',
  /** it bends towards the light in the sky, takes it and shuts its mouth */ 'feast',
  /** it has seen somebody: heads low, mouths open */ 'wrath',
  /** it is harnessed and pulls */ 'pull',
  /** how far the plough has come, 0..1 of the whole sea; what it has cut goes on glowing */ 'furrow',
  /** what was left of it: two fangs between the sea and the sky */ 'fangs',
  /** six eyes under the water */ 'eyes',
] as const;
export type Dial = (typeof DIALS)[number];
const REST: Readonly<Partial<Record<Dial, number>>> = { door: -1 };
export const dial = Object.fromEntries(DIALS.map((d) => [d, uniform(REST[d] ?? 0)])) as Record<Dial, N>;
/** Seconds since each of the three knocks; long ago = nobody has knocked. */
export const knocks: readonly N[] = [uniform(99), uniform(99), uniform(99)];
/** Seconds since the hammer fell on the stone. */
export const blow: N = uniform(99);

const turning = new Map<Dial, { from: number; to: number; sec: number; t: number }>();
/** A new picture: every dial stands where this shot wants it. */
export function setDials(at: Partial<Record<Dial, number>> = {}) {
  turning.clear();
  for (const d of DIALS) dial[d].value = at[d] ?? REST[d] ?? 0;
  for (const k of knocks) k.value = 99;
  blow.value = 99;
}
export const turnDial = (d: Dial, to: number, sec: number) => void turning.set(d, { from: dial[d].value, to, sec, t: 0 });
let next = 0;
export function knock() {
  knocks[next++ % knocks.length].value = 0;
}
/** One tick of a film. */
export function tickDials(dt = 1 / 60) {
  for (const k of [...knocks, blow]) k.value += dt;
  for (const [d, m] of turning) {
    m.t += dt;
    const u = Math.min(1, m.t / Math.max(0.001, m.sec));
    dial[d].value = m.from + (m.to - m.from) * u * u * (3 - 2 * u);
    if (u === 1) turning.delete(d);
  }
}
