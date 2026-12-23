import { each } from '../cast';
import { cue } from './cue';
import { rulesOf } from './rules';
import { HIP, type Key } from '../cast/beast';
import type { Fighter, World } from './types';

/**
 * Throws. Once the claws have closed, both bodies follow one path: `d` is the victim's hips ahead of the thrower,
 * `y` their height, `a` how far the victim has tipped (degrees, positive = on the back), `own` the thrower's hips.
 * The rules place the fighters by it and the picture bends the arms to it, so the hold never slips.
 */
export { HIP };
const OLD = each((b) => b.grab),
  YOUNG = each((b) => b.cub.grab);
export type Holder = Pick<Fighter, 'char' | 'form'>;
const grab = (f: Holder) => (f.form < 0 ? YOUNG : OLD)[f.char];
export const grabScore = (f: Holder) => grab(f).score;
/** Whether the victim is let go ahead (1) or behind (-1). */
export const grabSide = (f: Holder) => (f.form < 0 ? YOUNG[f.char].side : rulesOf(f.char).grab.side);
/** Where both bodies are at tick `t`; `from` is the distance at which the claws closed. Smooth through every key. */
export function grip(by: Holder, t: number, from: number): { d: number; y: number; a: number; own: number } {
  const p = grab(by).path;
  let i = 0;
  while (i < p.length - 2 && t > p[i + 1].t) i++;
  const k = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]],
    h = k[2].t - k[1].t,
    u = Math.max(0, Math.min(1, (t - k[1].t) / h));
  const of = (n: 'd' | 'y' | 'a' | 'own') => {
    const v = (o: Key) => (n === 'd' && o.t === 0 ? from : o[n]),
      m = (a: Key, b: Key) => (b.t === a.t ? 0 : ((v(b) - v(a)) / (b.t - a.t)) * h);
    const m0 = i === 0 ? 0 : m(k[0], k[2]),
      m1 = i === p.length - 2 ? m(k[1], k[2]) * 1.4 : m(k[1], k[3]),
      uu = u * u,
      u3 = uu * u;
    return Math.round(v(k[1]) * (2 * u3 - 3 * uu + 1) + m0 * (u3 - 2 * uu + u) + v(k[2]) * (3 * uu - 2 * u3) + m1 * (u3 - uu));
  };
  return { d: of('d'), y: of('y'), a: of('a'), own: of('own') };
}

/** Moves the pair along its path. The thrower gives way when the edge of the ring is too near. */
export function carry(w: World, a: Fighter, v: Fighter, t: number, dir: 1 | -1, from: number, edge: number) {
  const g = grip(a, t, from),
    last = grab(a).path.at(-1)!.d * dir,
    out = Math.abs(a.x + last) - (edge - 200);
  if (out > 0) a.x -= Math.sign(a.x + last) * Math.min(90, out);
  a.y = 0;
  a.facing = dir;
  v.facing = -dir as 1 | -1;
  v.state = 'thrown';
  v.t = t;
  v.x = Math.max(-edge, Math.min(edge, a.x + dir * g.d));
  v.y = Math.max(0, g.y - HIP);
  if (t === 1) w.events.push({ type: 'throw', by: w.sceneBy });
  if (a.form >= 0)
    for (const c of rulesOf(a.char).grab.cues) if (c.at.includes(t)) cue(w, c.id, a.x, { floor: 0, own: g.own, victim: g.y }[c.y]);
}
