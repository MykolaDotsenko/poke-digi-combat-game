import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, U } from '../src/sim/types';
import type { Quest } from '../src/quest';
import { SIZE } from '../src/quest/fray';
import { vent } from '../src/quest/fire';
import { firm, ground, left, top } from '../src/quest/land';

/** Plays the adventure the way a patient newcomer would: looks a jump ahead, strikes what stands in the way, hides from the sun. */
export function walker() {
  let hold = 0, // ticks for which the jump stays pressed
    tap = 0,
    stuck = 0,
    retreat = false,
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

    const worm = q.foes.find((e) => e.kind === 'serpent');
    // ---- the one under the bridge ----
    if (q.locked && worm) {
      const d = Math.abs(worm.x - f.x),
        ahead = worm.x > f.x === f.facing > 0,
        cone = q.hazards.find((h) => h.kind === 'cone' && Math.abs(h.x - f.x) < 1000),
        away = f.x < (level.field[0] + level.field[1]) / 2 ? R : L;
      if (hold) return U;
      if (worm.state === 'inhale') return f.y === 0 ? press(SPECIAL, 12) : 0;
      if (worm.state === 'sweep' && d < 2600 && (f.x - worm.x) * worm.face > 0) hold = 14;
      if (worm.state === 'aim') return worm.t > 24 ? away : 0;
      if (cone) return cone.x > f.x ? L : R;
      const flame = q.hazards.find((h) => h.kind === 'flame' && Math.abs(h.x - f.x) < 900);
      if (flame) return flame.x > f.x ? L : R;
      if (worm.state === 'rest' || worm.state === 'choke' || worm.state === 'drift') {
        if (d > 1500) return worm.state === 'drift' ? 0 : go(worm.x);
        return (ahead ? 0 : go(worm.x)) | press(tap % 50 < 25 ? LIGHT : HEAVY, 8);
      }
      return hold ? U : 0;
    }
    const old = q.foes.find((e) => e.kind === 'leshy');
    // ---- the master of the forest ----
    if (q.locked && old) {
      const d = Math.abs(old.x - f.x),
        ahead = (x: number) => x > f.x === f.facing > 0;
      if (q.hiding) {
        if (!q.echo) return f.y === 0 ? press(SPECIAL, 20) : 0;
        const x = q.hiding.x[q.hiding.right];
        if (Math.abs(x - f.x) > 1100) return go(x);
        return ahead(x) ? press(LIGHT, 14) : go(x);
      }
      const w = q.hazards.find((h) => h.kind === 'ridge' && Math.abs(h.x - f.x) < 1400 && (h.x - f.x) * h.vx < 0);
      if (w) hold = 14;
      if (hold) return U;
      const cone = q.hazards.find((h) => h.kind === 'cone' && Math.abs(h.x - f.x) < 900);
      if (cone) return cone.x > f.x ? L : R;
      if (old.state === 'lift' || old.state === 'sweep') return D;
      if (old.state === 'aim') return old.t > 26 && d < 2600 ? (old.x > f.x ? L : R) : 0;
      if (d > 1700) return go(old.x);
      return (ahead(old.x) ? 0 : go(old.x)) | press(tap % 50 < 25 ? LIGHT : HEAVY, 8);
    }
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
      if (foe.kind === 'cinder') {
        if (foe.state === 'reel') return d < 2600 ? (foe.x > f.x ? L : R) : 0;
        if (d < 1500) return ahead ? press(LIGHT, 6) : go(foe.x);
        if (d < 2600) return 0;
      }
      if (foe.kind === 'warden' && (foe.state === 'aim' || foe.state === 'strike') && d < 3300) return foe.x > f.x ? L : R;
      if (foe.kind === 'warden' && d < 1900) return ahead ? press(foe.state === 'rest' ? LIGHT : HEAVY, 8) : go(foe.x);
      const wave = q.hazards.find((h) => Math.abs(h.x - f.x) < 1300);
      if (wave) {
        hold = 12;
        return U;
      }
      if (foe.kind === 'straw' && (foe.state === 'aim' || foe.state === 'strike') && d < 2200) return D;
      if (foe.kind === 'boar' && foe.state === 'strike' && d < 2600) {
        hold = 22;
        return U;
      }
      if (d < SIZE[foe.kind][0] + 1300) return ahead ? press(foe.kind === 'mound' || tap % 60 < 20 ? HEAVY : LIGHT, 8) : go(foe.x);
      if (foe.kind === 'roller' && d < 2400) return press(LIGHT, 7);
    }
    // ---- trees that do not like to be looked at ----
    const tree = level.gates.find((o) => o.shy && !q.done.has(o.sign) && o.x - f.x > 0 && o.x - f.x < 2500);
    if (tree && f.y === 0) return q.look > 0 ? L : 0;
    // ---- up over a mushroom: in a circle whose way goes on above, or under a wall too high to jump ----
    const ring = level.loops.find((o) => f.x < o.x && f.x > o.x - o.back - 1500),
      steep = [400, 1200, 2000, 2800, 3600, 4400].some((d) => ground(level, f.x + d) > feet + 2300),
      cap = level.planks.find(
        (p) =>
          p.shape === 'cap' &&
          (ring?.up ? p.x > ring.x - ring.back - 500 && p.x < ring.x : Math.abs(p.x - f.x) < 6000 && p.y < feet + 2000),
      );
    if (cap && f.y === 0 && q.on < 0 && ((ring?.up && feet < ring.y - 1500) || steep)) {
      const m = cap.x + (cap.w >> 1);
      if (f.x > m - 1300) retreat = true;
      if (f.x < m - 1900) retreat = false;
      if (retreat) return L;
      if (m - f.x < 2300) {
        hold = 70;
        return R | U;
      }
      return R;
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
    // ---- the river is about to spit ----
    const spit = !q.chase && (level.vents ?? []).find((v) => v.x + v.w > f.x - 300 && v.x < f.x + 4200);
    if (spit && f.y === 0 && q.on < 0) {
      const t = (q.ticks + spit.shift) % (spit.on + spit.off),
        need = Math.ceil((spit.x + spit.w + 700 - f.x) / 100);
      if (spit.x > f.x + 500 && (vent(q, spit) > 0 || t + need > spit.off)) return spit.x < f.x + 1000 ? L : 0;
    }
    // ---- fire that has to hold its breath first ----
    const skin = level.planks.find((p) => p.shape === 'crust' && p.x > f.x - 200 && p.x < f.x + 1900 && p.y < feet + 1500);
    if (skin && f.y === 0 && level.planks[q.on]?.shape !== 'crust' && q.echo < 330 && ground(level, skin.x + 300) < -5000)
      return q.echo > 250 ? 0 : press(SPECIAL, 20);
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
        if (
          firm(q, p, s) &&
          p.shape !== 'moon' &&
          (p.shape !== 'crust' || ground(level, p.x + 200) < -5000) &&
          x > left(p, s) &&
          x < left(p, s) + p.w &&
          top(p, s) < feet + 2100
        )
          best = Math.max(best, top(p, s));
      });
      return best;
    };
    if (f.y === 0) {
      const riding = q.on >= 0 && level.planks[q.on].shape === 'lift' ? level.planks[q.on] : null;
      const shy = level.planks.findIndex((p, i) => p.shy && i !== q.on && left(p, q.planks[i]) + p.w > f.x + 500 && p.x - f.x < 9000),
        s = q.planks[shy];
      if (shy >= 0 && over(f.x + 620) < feet - 1500) {
        const l = left(level.planks[shy], s);
        // too far: turn round and let it come
        if (l - f.x > 3000) return q.look > 0 ? (stuck > 6 ? L : 0) : 0;
        if (q.look < 0) return R;
        hold = 30;
        return R | U;
      }
      const soon = over(f.x + 620),
        wall = ground(level, f.x + 700) > feet + 340;
      // down onto firm ground one simply walks, unless the way goes on up here
      if (!wall && soon < feet - 1500 && soon > -3000 && !(ring?.up && feet > ring.y)) return R;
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
    const below = over(f.x);
    if (f.vy < 0 && below > feet - 1500 && below > ground(level, f.x) + 900 && over(f.x + 900) < below - 900) return f.vx > 20 ? L : 0;
    const deep = over(f.x) < feet - 5000 && over(f.x + 900) < feet - 5000;
    return R | up | (f.vy < -60 && deep && f.airActions ? press(DASH, 2) : 0) | (GUARD & 0);
  };
}
