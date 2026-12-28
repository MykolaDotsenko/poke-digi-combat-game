import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type World } from '../src/sim/types';
import { settles } from '../src/sim/hunger';
import { bared, gulping, nameless, wyrmOf } from '../src/sim/wyrm';

/** A player who knows the three heads: gets out from under shadows, hops over what comes along the floor, ducks the tongue and the ray, and bites back when a neck lies there. */
export class Angler {
  private n = 0;
  private seen = '';
  private since = 0;
  private miss = false;
  constructor(
    private react = 14,
    private seed = 7,
    /** how often a sign is missed, out of ten */ private slack = 2,
  ) {}
  private roll() {
    return (this.seed = (this.seed * 16807) % 2147483647) % 10;
  }
  think(w: World): number {
    this.n++;
    const [p, f] = w.f,
      b = wyrmOf(w)!,
      m = f.state === 'attack' ? f.move : f.state,
      dx = f.x - p.x,
      to = dx > 0 ? R : L,
      dist = Math.abs(dx),
      tap = (k: number) => (this.n % 6 < 2 ? k : 0);
    if (m !== this.seen) {
      this.seen = m;
      this.since = 0;
      this.miss = this.roll() < this.slack;
    } else this.since++;
    if (w.phase !== 'fight') return tap(LIGHT);
    if (b.stage === 2) return dist > 1500 ? to : tap(LIGHT);
    const knows = this.since >= this.react && !this.miss;
    const wave = w.shots.find((s) => s.owner === 1 && s.vx && Math.sign(p.x - s.x) === Math.sign(s.vx) && Math.abs(p.x - s.x) < 1250);
    if (wave && !this.miss && p.y === 0) return U;
    const spot = w.shots.find((s) => s.owner === 1 && !s.vx && Math.abs(p.x - s.x) < s.r + 320);
    if (spot && !this.miss && p.y === 0) return (p.x >= spot.x !== Math.abs(p.x) > 4100 ? R : L) | (spot.wait < 30 ? tap(DASH) : 0);
    if (knows && !bared(f)) {
      if ((m === 'lunge' || m === 'twin') && f.t < 49) return dist < 4200 || f.t > 30 ? GUARD : 0;
      if (m === 'slam') return f.t < settles(p) - 2 ? 0 : (p.x > 0 ? L : R) | tap(DASH);
      if (m === 'sweep' && f.t > 40) return dist < 2500 && dx * f.facing < 0 && p.y === 0 ? U : 0;
      if (m === 'lick' && f.t < 46) return D;
      if (m === 'ray' && f.t > 34 && f.t < 76) return D;
    }
    if (bared(f) || (gulping(f) && f.y < 700)) {
      if (dist > 1650) return to | (dist > 3000 ? tap(DASH) : 0);
      if (p.meter >= 1000) return tap(SURGE);
      const k = this.n % 40;
      return k < 2 ? LIGHT : k > 7 && k < 10 ? LIGHT : k > 15 && k < 18 ? HEAVY : k > 26 && k < 29 ? HEAVY : 0;
    }
    // the light can be defended from below
    if (m === 'dusk' && !nameless(w)) return tap(SPECIAL);
    if (Math.abs(p.x) > 2600) return p.x > 0 ? L : R;
    return this.n % 90 < 2 && dist > 1800 ? SPECIAL : 0;
  }
}
