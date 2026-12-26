import type { Flight, Guise } from '../../render/avatar';
import { MM } from '../../render/units';
import { STAGE } from '../../sim/constants';
import { def } from '../../sim/fighter';
import { LINE, LINES, MAN, TURN, flight } from './rules';

const clamp = (u: number) => Math.max(0, Math.min(1, u)),
  ease = (u: number) => u * u * (3 - 2 * u),
  mix = (a: number, b: number, u: number) => a + (b - a) * u,
  SIZE = 1.5;

/** Wings: `beat` -1 up .. 1 down, `fold` 0 spread .. 1 drawn back like a bow. A falcon beats fast and shallow, and glides in between. */
const wings = (beat: number, late: number, fold: number) => ({
  wing1: [0, -34 * fold, mix(beat * 34, -4, fold)] as const,
  wing2: [0, 62 * fold - 6 * Math.max(0, -late), mix(late * 22, 4, fold)] as const,
  wing3: [0, -40 * fold - 12 * Math.max(0, -late), mix(late * 30, 2, fold)] as const,
});
const flaps = (time: number, rate: number) => [Math.sin(time * rate), Math.sin(time * rate - 0.9)] as const;

/** The super strike: out of the sparks, straight through the ring at the height of a chest, round at the edge, and back. */
function through(f: Parameters<NonNullable<Guise['pose']>>[0], time: number): Flight | null {
  const m = def(f).moves.super,
    n = f.t - m.startup,
    late = n - m.active;
  if (n < -1 || late > 6) return null;
  const [a, b] = flaps(time, 38),
    up = 1.35;
  if (n < 5) {
    const k = ease(clamp((n + 1) / 6));
    return {
      at: [mix(0.5, 0, k), mix(0.35, up, k)],
      pitch: mix(58, 4, k),
      roll: -16,
      yaw: 24,
      size: mix(0.35, SIZE, clamp((n + 2) / 4)),
      bones: { ...wings(a, b, 0.1), neck: [mix(-20, 0, k)], head: [mix(-20, 0, k)], tail1: [6 * a], leg: [-46], jaw: [-24] },
    };
  }
  if (late > 0) {
    const k = ease(late / 6);
    return {
      at: [0, mix(up, 1, k)],
      pitch: mix(0, 44, k),
      roll: -10,
      yaw: 26,
      size: mix(SIZE, 0.6, k),
      bones: { ...wings(-0.8, -0.6, 0), neck: [-16 * k], head: [-14 * k], tail1: [-30 * k], leg: [40 * k], jaw: [-10] },
    };
  }
  // At the edge he stands on one wing and shows us his back.
  const edge = clamp(1 - (STAGE - Math.abs(f.x)) / 1300) * (n < m.active - 8 ? 1 : 0),
    glide = 0.35 + 0.65 * clamp(Math.sin(time * 9) * 2);
  return {
    at: [0, up + 0.45 * edge + 0.05 * Math.sin(time * 14)],
    pitch: 5 * Math.sin(time * 11) + 14 * edge,
    roll: -18 - 52 * edge,
    yaw: 16 + 62 * edge,
    size: SIZE,
    bones: {
      ...wings(a * (1 - glide * 0.7), b * (1 - glide * 0.7), 0.42 * glide * (1 - edge)),
      neck: [4],
      head: [2],
      tail1: [5 * b, 10 * edge],
      leg: [-52],
      jaw: [-22],
    },
  };
}
/** The finale: four straight lines, and a loop between every two. */
function lines(t: number, time: number, y: number): Flight | null {
  if (t < TURN || t >= MAN) return null;
  const [x0, y0] = flight(t),
    [x1, y1] = flight(t + 1),
    // the body looks where it goes; the group is turned by the fighter, so only the climb is left
    climb = (Math.atan2(y1 - y0, Math.abs(x1 - x0) + 1) * 180) / Math.PI,
    on = LINES.some((l) => t >= l && t < l + LINE),
    [a, b] = flaps(time, 34),
    grow = clamp((t - TURN + 1) / 5);
  return {
    at: [0, y * MM + 1],
    pitch: climb,
    roll: on ? -24 : -58,
    yaw: on ? 14 : 34,
    size: mix(0.4, 1.35, grow),
    bones: {
      ...wings(a, b, on ? 0.75 : 0.1),
      neck: [2],
      head: [2],
      tail1: [on ? 0 : -12],
      leg: [-54],
      jaw: [on ? -28 : -4],
    },
  };
}
export const avatar: Guise = {
  sculpt: 'svaroh-falcon',
  pose: (f, scene, time) => {
    if (f.state === 'surging') return null;
    if (scene) return f.move === 'finale' ? lines(scene, time, f.y) : null;
    return f.state === 'attack' && f.move === 'super' ? through(f, time) : null;
  },
};
