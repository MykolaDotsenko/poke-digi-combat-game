import type { CharId, Fighter, World } from './types';
import type { Score } from './finale';

/**
 * Throws. Once the claws have closed, both bodies follow one path: `d` is the victim's hips ahead of the thrower,
 * `y` their height, `a` how far the victim has tipped (degrees, positive = on the back), `own` the thrower's hips.
 * The rules place the fighters by it and the picture bends the arms to it, so the hold never slips.
 */
interface Key { t: number; d: number; y: number; a: number; own: number }
export const HIP = 1100;
const PATH: Record<CharId, readonly Key[]> = {
  // Yank, roll on the back, feet in the belly, and over the head.
  zivra: [{ t: 0, d: 0, y: HIP, a: 0, own: HIP }, { t: 9, d: 900, y: 1080, a: -14, own: 980 }, { t: 17, d: 640, y: 1240, a: -56, own: 420 }, { t: 24, d: 40, y: 1760, a: -112, own: 300 }, { t: 32, d: -900, y: 1560, a: -186, own: 330 }, { t: 40, d: -1750, y: 340, a: -270, own: 420 }],
  // Scoop, press overhead, hold for a breath, and down.
  kordrak: [{ t: 0, d: 0, y: HIP, a: 0, own: HIP }, { t: 9, d: 860, y: 1000, a: 14, own: 860 }, { t: 19, d: 420, y: 2050, a: 64, own: 1080 }, { t: 25, d: -200, y: 2600, a: 92, own: 1130 }, { t: 37, d: -240, y: 2680, a: 90, own: 1150 }, { t: 40, d: 300, y: 2560, a: 88, own: 1080 }, { t: 45, d: 1300, y: 330, a: 90, own: 760 }],
};
export const GRAB: Record<CharId, Score> = {
  zivra: { end: 40, blows: [{ t: 40, damage: 116, heavy: true, at: 300 }] },
  kordrak: { end: 45, blows: [{ t: 45, damage: 125, heavy: true, at: 300 }] },
};
/** Where both bodies are at tick `t`; `from` is the distance at which the claws closed. Smooth through every key. */
export function grip(char: CharId, t: number, from: number): { d: number; y: number; a: number; own: number } {
  const p = PATH[char]; let i = 0; while (i < p.length - 2 && t > p[i + 1].t) i++;
  const k = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]], h = k[2].t - k[1].t, u = Math.max(0, Math.min(1, (t - k[1].t) / h));
  const of = (n: 'd' | 'y' | 'a' | 'own') => {
    const v = (o: Key) => (n === 'd' && o.t === 0 ? from : o[n]), m = (a: Key, b: Key) => (b.t === a.t ? 0 : ((v(b) - v(a)) / (b.t - a.t)) * h);
    const m0 = i === 0 ? 0 : m(k[0], k[2]), m1 = i === p.length - 2 ? m(k[1], k[2]) * 1.4 : m(k[1], k[3]), uu = u * u, u3 = uu * u;
    return Math.round(v(k[1]) * (2 * u3 - 3 * uu + 1) + m0 * (u3 - 2 * uu + u) + v(k[2]) * (3 * uu - 2 * u3) + m1 * (u3 - uu));
  };
  return { d: of('d'), y: of('y'), a: of('a'), own: of('own') };
}

/** Moves the pair along its path. The thrower gives way when the edge of the ring is too near. */
export function carry(w: World, a: Fighter, v: Fighter, t: number, dir: 1 | -1, from: number, edge: number) {
  const g = grip(a.char, t, from), last = PATH[a.char][PATH[a.char].length - 1].d * dir, out = Math.abs(a.x + last) - (edge - 200);
  if (out > 0) a.x -= Math.sign(a.x + last) * Math.min(90, out);
  a.y = 0; a.facing = dir; v.facing = (-dir) as 1 | -1; v.state = 'thrown'; v.t = t;
  v.x = Math.max(-edge, Math.min(edge, a.x + dir * g.d)); v.y = Math.max(0, g.y - HIP);
  if (t === 1) w.events.push({ type: 'throw', by: w.sceneBy });
  else if (a.char === 'zivra' && t === 17) w.events.push({ type: 'beat', by: w.sceneBy, id: 'roll', x: a.x, y: 0 });
  else if (a.char === 'kordrak' && t === 24) w.events.push({ type: 'beat', by: w.sceneBy, id: 'hoist', x: a.x, y: g.y });
}
