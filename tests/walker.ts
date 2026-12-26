import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, U } from '../src/sim/types';
import type { Quest } from '../src/quest';
import { SIZE } from '../src/quest/fray';
import { firm, ground, left, top } from '../src/quest/land';

/** Plays the adventure the way a patient newcomer would: looks a jump ahead, strikes what stands in the way, hides from the sun. */
export function walker() {
  let hold = 0, // ticks for which the jump stays pressed
    tap = 0,
    stuck = 0,
    wasX = 0;
  return (q: Quest): number => {
    const f = q.w.f[0],
      { level } = q,
      feet = q.floor + f.y;
    tap++;
    stuck = Math.abs(f.x - wasX) < 20 ? stuck + 1 : 0;
    wasX = f.x;
    const press = (b: number, every = 9) => (tap % every === 0 ? b : 0);
    const go = (x: number) => (x > f.x + 150 ? R : x < f.x - 150 ? L : 0);
    if (hold > 0) hold--;
    const up = hold > 0 ? U : 0;

    const lady = q.foes.find((e) => e.kind === 'lady' && !e.stray);
    // ---- the last meeting ----
    if (q.locked && lady) {
      const shade = level.noons.at(-1)!.shade.map(([a, b]) => (a + b) >> 1);
      const near = shade.reduce((a, b) => (Math.abs(a - f.x) < Math.abs(b - f.x) ? a : b));
      if (q.riddle) {
        const x = q.riddle.x[q.riddle.right];
        return Math.abs(x - f.x) < 1100 ? (go(x) && x > f.x === f.facing > 0 ? press(LIGHT, 14) : go(x)) : go(x);
      }
      if (lady.state === 'rise' || lady.state === 'blaze') return go(near);
      const reaper = q.foes.find((e) => e.state === 'reap' || (e.kind === 'lady' && e.state === 'aim' && e.t > 24));
      if (reaper && Math.abs(reaper.x - f.x) < 3600) hold = 14;
      const w = q.hazards.find((h) => Math.abs(h.x - f.x) < 1500 && (h.x - f.x) * h.vx < 0);
      if (w) hold = 14;
      if (hold) return U;
      if (['rest', 'drift', 'whirl'].includes(lady.state)) {
        const d = Math.abs(lady.x - f.x);
        if (d < 1500) return (lady.x > f.x === f.facing > 0 ? 0 : go(lady.x)) | press(tap % 50 < 25 ? LIGHT : HEAVY, 8);
        return go(lady.x);
      }
      return 0;
    }
    // ---- somebody in the way ----
    const foe = q.foes
      .filter((e) => e.state !== 'dead' && e.kind !== 'lady' && e.x > f.x - 1500 && e.x < f.x + 2600 && Math.abs(e.y - feet) < 2600)
      .sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
    if (foe && f.y === 0 && !hold) {
      const d = Math.abs(foe.x - f.x),
        ahead = foe.x > f.x === f.facing > 0;
      const wave = q.hazards.find((h) => Math.abs(h.x - f.x) < 1300);
      if (wave) {
        hold = 12;
        return U;
      }
      if (foe.kind === 'straw' && (foe.state === 'aim' || foe.state === 'strike') && d < 2200) return D;
      if (d < SIZE[foe.kind][0] + 1300) return ahead ? press(foe.kind === 'mound' || tap % 60 < 20 ? HEAVY : LIGHT, 8) : go(foe.x);
      if (foe.kind === 'roller' && d < 2400) return press(LIGHT, 7);
    }
    // ---- the stones and their gate ----
    const g = level.choirs.find((c) => !q.done.has(c.sign) && f.x > c.x[0] - 1500);
    if (g && f.y === 0) {
      if (!q.choir.heard.length && q.choir.n < 0 && !q.echo) return press(SPECIAL, 20);
      if (q.choir.n >= 0) return 0;
      const x = g.x[g.order[q.choir.heard.length]];
      if (Math.abs(x - f.x) > 1000) return go(x);
      return x > f.x === f.facing > 0 ? press(LIGHT, 24) : go(x);
    }
    // ---- the sun ----
    const field = level.noons.find((n) => n !== level.noons.at(-1) && f.x > n.x - 200 && f.x < n.x + n.w);
    if (field && f.y === 0 && q.on < 0) {
      const next = field.shade.map(([a, b]) => (a + b) >> 1).filter((x) => x >= f.x - 400)[0];
      if (next !== undefined && Math.abs(next - f.x) < 500 && q.noonT > 130) return 0;
    }
    if (hold) return R | up;
    // ---- a cable ----
    const c = level.cables.find((k) => k.x - f.x > 0 && k.x - f.x < 1500);
    if (c && f.y === 0) {
      hold = 24;
      return R | U;
    }
    // ---- the ground ends ----
    const over = (x: number) => {
      let best = ground(level, x);
      level.planks.forEach((p, i) => {
        const s = q.planks[i];
        if (firm(q, p, s) && p.shape !== 'moon' && x > left(p, s) && x < left(p, s) + p.w && top(p, s) < feet + 2100)
          best = Math.max(best, top(p, s));
      });
      return best;
    };
    if (f.y === 0) {
      const riding = q.on >= 0 && level.planks[q.on].shape === 'lift' ? level.planks[q.on] : null;
      const soon = over(f.x + 620),
        wall = ground(level, f.x + 700) > feet + 340;
      if (soon < feet - 1500 || wall) {
        // look for a place to land on
        for (let d = wall ? 700 : 1300; d < 5200; d += 300) {
          const y = over(f.x + d);
          if (y > feet - 3500 && y < feet + (d < 1200 ? 2200 : d < 3600 ? 1900 : 700)) {
            if (d > 4200 && stuck < 200) break;
            hold = 24;
            return R | U;
          }
        }
        return 0; // wait for the lift
      }
      if (riding && wall) return 0;
      return R | (stuck > 40 ? U : 0) | (stuck > 40 ? ((hold = 20), 0) : 0);
    }
    // ---- in the air ----
    const deep = over(f.x) < feet - 5000 && over(f.x + 900) < feet - 5000;
    return R | up | (f.vy < -60 && deep && f.airActions ? press(DASH, 2) : 0) | (GUARD & 0);
  };
}
