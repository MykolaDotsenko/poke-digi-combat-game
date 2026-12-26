import type { Look } from '../../render/look';
import type { Flight, Guise } from '../../render/avatar';
import { FALL, GRIP, PART, TURN } from '../../kin/god/rules';
import { def } from '../../sim/fighter';
import { MM } from '../../render/units';

const clamp = (u: number) => Math.max(0, Math.min(1, u)),
  ease = (u: number) => u * u * (3 - 2 * u),
  mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** Wings: `beat` -1 up .. 1 down, `fold` 0 spread .. 1 drawn in for the fall. The tips follow late, as feathers do. */
const wings = (beat: number, late: number, fold: number) => ({
  wing1: [0, -58 * fold, mix(beat * 46 - 4, 6, fold)] as const,
  wing2: [0, 74 * fold - 8 * Math.max(0, -late), mix(late * 30, -4, fold)] as const,
  wing3: [0, -62 * fold - 14 * Math.max(0, -late), mix(late * 34, 2, fold)] as const,
});
const flaps = (time: number, rate: number) => [Math.sin(time * rate), Math.sin(time * rate - 0.9)] as const;

/** The super strike: three great beats up, a breath in the sun, and down with the thunder. */
function strike(f: Parameters<NonNullable<Guise['pose']>>[0], time: number): Flight | null {
  const m = def(f).moves.super,
    n = f.t - m.startup,
    { up, hang } = m.soar!;
  if (n < 0) return null;
  const y = f.y * MM + 1.2;
  if (n < up + 2) {
    const [a, b] = flaps(time, 26),
      k = ease(clamp(n / up));
    return {
      at: [0, y],
      pitch: mix(64, 40, k),
      roll: -12,
      yaw: 24,
      size: 0.5 + 0.9 * clamp(n / 4),
      bones: { ...wings(a, b, 0.05), neck: [-22], head: [-24], tail1: [8 * a], leg: [-50], jaw: [0] },
    };
  }
  if (n < up + hang) {
    // he turns over the shoulder and looks down
    const k = ease(clamp((n - up - 2) / (hang - 2)));
    return {
      at: [0, y],
      pitch: mix(40, -28, k),
      roll: mix(-12, -30, Math.sin(k * Math.PI)),
      yaw: 26,
      size: 1.4,
      bones: { ...wings(-0.75, -0.4, 0.1 * k), neck: [mix(-22, 6, k)], head: [mix(-24, 4, k)], tail1: [-14], leg: [-20], jaw: [-22] },
    };
  }
  const k = clamp((n - up - hang) / 3);
  return {
    at: [0, y],
    pitch: mix(-28, -58, k),
    roll: -10,
    yaw: 20,
    size: 1.4,
    bones: { ...wings(-0.2, -0.1, 0.85 * k), neck: [18 * k], head: [16 * k], tail1: [6], leg: [62 * k], claw: [30 * k], jaw: [-26] },
  };
}
/** His part of the finale: over the head in a bow, claws into the shoulders, and up through the clouds. */
function carry(f: Parameters<NonNullable<Guise['pose']>>[0], t: number, time: number): Flight | null {
  if (t < TURN || t >= FALL) return null;
  const y = f.y * MM + 0.55;
  if (t < GRIP) {
    const k = (t - TURN) / (GRIP - TURN),
      [a, b] = flaps(time, 24);
    return {
      at: [0, y],
      pitch: mix(58, -22, ease(k)),
      roll: -14,
      yaw: 24,
      size: 0.5 + 0.7 * clamp(k * 3),
      bones: { ...wings(a, b, 0), neck: [-18 + 30 * k], head: [-14 + 22 * k], leg: [70 * k], claw: [36 * k], tail1: [-16 * k], jaw: [-20] },
    };
  }
  if (t < PART) {
    const [a, b] = flaps(time, 15),
      top = ease(clamp((t - 90) / 12));
    return {
      at: [-0.1, y - 0.1 + 0.12 * a],
      pitch: mix(30 - 5 * a, 8, top),
      roll: -10,
      yaw: 26 + 10 * top,
      size: 1.2,
      bones: { ...wings(a, b, 0), neck: [4 - 4 * a], head: [-8], leg: [22], claw: [20], tail1: [-10 + 8 * a], jaw: [top ? -24 * top : 0] },
    };
  }
  const k = ease((t - PART) / (FALL - PART));
  return {
    at: [0, y],
    pitch: mix(8, 26, k),
    roll: mix(-10, -36, Math.sin(k * Math.PI)),
    yaw: 30,
    size: mix(1.2, 0.7, clamp(k * 2 - 1)),
    bones: { ...wings(-0.7, -0.5, 0), neck: [6], head: [4], leg: [-30], tail1: [-12], jaw: [-26] },
  };
}

const look: Partial<Look> = {
  avatar: {
    sculpt: 'perun-eagle',
    pose: (f, scene, time) =>
      scene && f.state !== 'surging' ? carry(f, scene, time) : f.state === 'attack' && f.move === 'super' ? strike(f, time) : null,
  },
};
export default look;
