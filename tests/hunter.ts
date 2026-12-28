import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type World } from '../src/sim/types';
import { below, open, type Mole } from '../src/sim/giant';

/** A player who knows how the one from under the bottom fights: hops over what runs along the floor, holds a guard, and eats him out of his patience. */
export class Hunter {
  private n = 0;
  private held = 0;
  private seen = '';
  private since = 0;
  constructor(
    private react = 14,
    private seed = 7,
    /** how often a sign is missed, out of ten */ private slack = 2,
  ) {}
  private miss = false;
  private roll() {
    return (this.seed = (this.seed * 16807) % 2147483647) % 10;
  }
  think(w: World): number {
    this.n++;
    const [p, f] = w.f,
      m = f.state === 'attack' ? f.move : f.state,
      dx = f.x - p.x,
      to = dx > 0 ? R : L,
      away = dx > 0 ? L : R,
      dist = Math.abs(dx),
      tap = (b: number) => (this.n % 6 < 2 ? b : 0);
    if (m !== this.seen) {
      this.seen = m;
      this.since = 0;
      this.miss = this.roll() < this.slack;
    } else this.since++;
    if (w.phase !== 'fight') return tap(LIGHT);
    if (this.held > 0) this.held--;
    const knows = this.since >= this.react && !this.miss;
    // rings in the floor
    const wave = w.shots.find((s) => s.owner === 1 && Math.sign(p.x - s.x) === Math.sign(s.vx) && Math.abs(p.x - s.x) < 1150);
    if (wave && !this.miss && p.y === 0) return U;
    // What was inside: one light touch.
    if ((w.boss as Mole).stage === 3) return dist > 1000 ? to : tap(LIGHT);
    // a lit place, the shadow of a stone: out of it by the shorter way
    const spot = w.shots.find((s) => s.owner === 1 && !s.vx && Math.abs(p.x - s.x) < s.r + 260);
    if (spot && !this.miss && p.y === 0) return (p.x >= spot.x ? R : L) | (spot.wait < 26 ? tap(DASH) : 0);
    if (m === 'lash' && knows && f.t < 42) return dist < 3900 ? D : 0;
    // taut wires tear, and a throat at the Core can be filled
    if (m === 'current' && knows && dist < 2250) return tap(HEAVY);
    if (!open(f) && knows) {
      if (m === 'rush' && f.t > 40) return dist < 2900 && p.y === 0 ? U : 0;
      if (m === 'surface' && f.t < 40 && dist < 1700) return away | tap(DASH);
      if (below(f)) return 0;
      if ((m === 'bite' || m === 'swipe' || m === 'kick' || m === 'belch') && f.t < 44) return dist < 3300 ? GUARD : 0;
    }
    if (below(f)) return this.n % 40 < 12 ? away : 0;
    if (p.meter >= 1000 && dist < 2700) return tap(SURGE);
    if (dist > 2250) return to | (dist > 3400 && !open(f) && this.n % 50 < 3 ? SPECIAL : 0);
    const k = this.n % 44;
    return k < 2 ? LIGHT : k > 7 && k < 10 ? LIGHT : k > 16 && k < 19 ? HEAVY : k > 28 && k < 31 ? SPECIAL | to : 0;
  }
}
