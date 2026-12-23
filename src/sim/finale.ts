import type { CharId, Fighter, World } from './types';

/**
 * A finale that lands takes both fighters into a scene of its own. The clock and the controls wait;
 * every place and blow below is counted in ticks since the first touch, so the picture can follow the same score.
 */
export interface Blow { t: number; damage: number; heavy?: boolean; /** height of the blow on the victim, for the reaction */ at: number }
export interface Score { blows: readonly Blow[]; end: number }
export const SCORE: Record<CharId, Score> = {
  // Five cuts, faster and faster, a kick into the clouds, and one bolt back down.
  zivra: { end: 118, blows: [{ t: 7, damage: 13, at: 1500 }, { t: 18, damage: 13, at: 900 }, { t: 27, damage: 13, at: 1500 }, { t: 35, damage: 13, at: 900 }, { t: 42, damage: 13, at: 1500 }, { t: 58, damage: 24, heavy: true, at: 1300 }, { t: 111, damage: 18, heavy: true, at: 700 }, { t: 118, damage: 82, heavy: true, at: 300 }] },
  // Hammered out of the air, pounded into the stone, then the furnace opens.
  kordrak: { end: 134, blows: [{ t: 40, damage: 34, heavy: true, at: 900 }, { t: 58, damage: 20, heavy: true, at: 300 }, { t: 104, damage: 9, at: 1100 }, { t: 109, damage: 9, at: 1100 }, { t: 114, damage: 9, at: 1100 }, { t: 119, damage: 9, at: 1100 }, { t: 124, damage: 9, at: 1100 }, { t: 134, damage: 88, heavy: true, at: 400 }] },
  // The lake freezes and nothing moves. One pass, one crack after another, and the ice lets go.
  tykhovii: { end: 124, blows: [{ t: 66, damage: 44, heavy: true, at: 1400 }, { t: 88, damage: 9, at: 1500 }, { t: 98, damage: 9, at: 900 }, { t: 106, damage: 9, at: 1300 }, { t: 112, damage: 9, at: 600 }, { t: 124, damage: 108, heavy: true, at: 1100 }] },
};
/** Side of the victim Zivra stands on before each cut; she starts where she struck. */
const CUTS = [7, 18, 27, 35, 42], REST = 1750;
const lerp = (a: number, b: number, n: number, d: number) => Math.trunc(a + ((b - a) * Math.max(0, Math.min(n, d))) / d);

/** Ticks of the silence: he has arrived, he moves, he has passed. */
export const STILL = [34, 62, 68] as const;
/** Moves both bodies to their marks for tick `t`. `dir` is the way the attacker faced at the first touch, `from` its distance then. */
export function place(w: World, a: Fighter, v: Fighter, t: number, dir: 1 | -1, from: number, floor: (f: Fighter) => void) {
  // The victim falls slowly enough for the scene to be read.
  if (v.y > 0) {
    v.vy -= a.char === 'zivra' && t > 74 ? 2 : 6; v.y += v.vy; v.x += v.vx;
    if (v.y <= 0) { v.y = 0; v.vy = 0; v.vx = 0; floor(v); }
  } else { v.x += v.vx; v.vx = Math.trunc((v.vx * 8) / 10); }
  if (a.char === 'zivra') {
    if (t <= 45) {
      const i = CUTS.findIndex((c) => t <= c + 3), k = i < 0 ? 4 : i, s = (k % 2 ? 1 : -1) * dir;
      a.facing = (-s) as 1 | -1; a.x = v.x + (k === 0 ? lerp(-dir * from, dir * REST, t - 4, 6) : lerp(s * REST, -s * REST, t - (CUTS[k] - 3), 6)); a.y = 0;
      if (t === CUTS[k] - 3) w.events.push({ type: 'beat', by: w.sceneBy, id: 'cut', x: a.x, y: 1200 });
    } else if (t <= 66) {
      // Back in under the guard for the kick that sends the victim up.
      a.facing = (-dir) as 1 | -1; a.x = v.x + dir * lerp(REST, 1080, t - 46, 9);
    } else if (t <= 104) {
      if (t === 70) w.events.push({ type: 'beat', by: w.sceneBy, id: 'leap', x: a.x, y: 0 });
      if (t === 88) w.events.push({ type: 'beat', by: w.sceneBy, id: 'bolt', x: a.x, y: a.y });
      const u = Math.max(0, Math.min(22, t - 70)); a.y = Math.trunc((5000 * (44 * u - u * u)) / 484); a.x = v.x + dir * lerp(1080, 420, t - 70, 22);
    } else {
      if (t === 105) w.events.push({ type: 'beat', by: w.sceneBy, id: 'dive', x: a.x, y: a.y });
      if (t < 111) { a.y = lerp(5000, v.y + 700, t - 104, 7); a.x = v.x + dir * lerp(420, 200, t - 104, 7); }
      else { v.y = Math.max(1, lerp(v.y, 0, t - 110, 118 - 110)); v.vy = 0; a.y = t >= 117 ? 0 : v.y + 500; a.x = v.x + dir * 200; }
    }
    return;
  }
  if (a.char === 'tykhovii') {
    // He skates up on one leg, waits a breath longer than is bearable, and is suddenly on the other side.
    if (t === 1) w.events.push({ type: 'beat', by: w.sceneBy, id: 'hush', x: v.x, y: 0 });
    a.y = 0; v.vx = 0;
    const [here, go, past] = STILL; a.x = v.x - dir * (t <= here ? lerp(from, 1700, t - 6, here - 6) : t < go ? 1700 : lerp(1700, -1650, t - go, past - go));
    if (t === go) w.events.push({ type: 'beat', by: w.sceneBy, id: 'pass', x: a.x, y: 1300 });
    if (t === 80 || t === 88 || t === 98 || t === 106 || t === 112) w.events.push({ type: 'beat', by: w.sceneBy, id: 'crack', x: v.x, y: 1100 });
    return;
  }
  if (t === 1) w.events.push({ type: 'beat', by: w.sceneBy, id: 'quake', x: v.x, y: 0 });
  const mark = v.x - dir * 1150;
  if (t <= 40) { a.x = lerp(v.x - dir * from, mark, t - 4, 30); const u = Math.max(0, Math.min(18, t - 26)); a.y = Math.trunc((1100 * u * (22 - u)) / 121); }
  else if (t <= 46) a.y = Math.max(0, a.y - 180);
  else if (t >= 70 && t <= 84) { if (t === 70) w.events.push({ type: 'dash', by: w.sceneBy }); a.x = v.x - dir * lerp(1150, 3000, t - 70, 14); const u = t - 70; a.y = Math.trunc((180 * u * (14 - u)) / 49); }
  if (t === 78 && v.state === 'down') { v.state = 'getup'; v.t = 0; }
  if (t === 84) w.events.push({ type: 'beat', by: w.sceneBy, id: 'inhale', x: a.x, y: 1900 });
  if (t === 100) w.events.push({ type: 'beat', by: w.sceneBy, id: 'breath', x: a.x, y: 1900 });
}
