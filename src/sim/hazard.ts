/**
 * Dangers of the arenas. They live only at the edges, treat both fighters alike, always warn first
 * and never take the last point of health: a round is decided by the fighters.
 */
export type Ground = 'forge' | 'mere' | 'rift';
export const GROUNDS: readonly Ground[] = ['forge', 'mere', 'rift'];
export const isGround = (p: string): p is Ground => (GROUNDS as readonly string[]).includes(p);

/** Width of the dangerous strip along each edge, in thousandths of a metre. Wide enough for both the cornered fighter and the one who corners. */
export const STRIP = 2000;

export interface Danger {
  /** Ticks of warning, then ticks during which it hurts. */
  warn: number; burst: number; damage: number;
  /** How high above the floor it reaches: the current can be jumped over, the eruption can not. */
  top: number;
  /** Quiet time: at least this, plus up to `more`. */
  rest: number; more: number;
}
export const DANGER: Record<'forge' | 'rift', Danger> = {
  forge: { warn: 84, burst: 30, damage: 48, top: 3600, rest: 430, more: 220 },
  rift: { warn: 72, burst: 18, damage: 30, top: 420, rest: 390, more: 200 },
};

export interface Hazard {
  ground: Ground;
  /** Which edge is in danger: -1 left, 1 right, 0 both. */
  side: -1 | 0 | 1;
  stage: 'rest' | 'warn' | 'burst'; t: number;
  /** Who has already been caught by this burst. */
  hit: [boolean, boolean];
  seed: number;
}

const roll = (h: Hazard, n: number) => { h.seed = (h.seed * 48271) % 2147483647; return h.seed % n; };
/** Everything is calm again and the next outbreak is drawn. */
export function calm(h: Hazard) {
  h.stage = 'rest'; h.hit = [false, false]; if (h.ground === 'mere') { h.t = 0; h.side = 0; return; }
  const d = DANGER[h.ground]; h.t = d.rest + roll(h, d.more); h.side = h.ground === 'rift' ? 0 : roll(h, 2) ? 1 : -1;
}
export function hazard(ground: Ground, seed = 1): Hazard { const h: Hazard = { ground, side: 0, stage: 'rest', t: 0, hit: [false, false], seed: (Math.abs(Math.trunc(seed)) % 2147483646) + 1 }; for (let i = 0; i < 3; i++) roll(h, 2); calm(h); return h; }

/** Moves the clock by one tick; tells when a warning or an outbreak begins. */
export function brew(h: Hazard): 'omen' | 'erupt' | '' {
  if (h.ground === 'mere' || --h.t > 0) return '';
  const d = DANGER[h.ground];
  if (h.stage === 'rest') { h.stage = 'warn'; h.t = d.warn; return 'omen'; }
  if (h.stage === 'warn') { h.stage = 'burst'; h.t = d.burst; h.hit = [false, false]; return 'erupt'; }
  calm(h); return '';
}
/** Whether a place on the floor belongs to the strip in danger. */
export const inStrip = (h: Hazard, x: number, edge: number) => Math.abs(x) > edge - STRIP && (h.side === 0 || Math.sign(x) === h.side);
/** Speed on clear ice: it changes by a small step only, and never sticks. */
export function glide(now: number, want: number, step: number) { const d = want - now; return Math.abs(d) <= step ? want : now + Math.sign(d) * step; }
