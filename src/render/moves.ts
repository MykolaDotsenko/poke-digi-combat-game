import { D } from '../sim/types';
import { stageOf } from '../sim/fighter';
import {
  Z,
  blend,
  clamp,
  ease,
  fromPose,
  grounded,
  layer,
  quake,
  roll,
  sample,
  through,
  tilt,
  tmp,
  under,
  type ClipName,
  type Shape,
} from './body';
import type { Manner, Cue, Play, Scene, Walk } from './manner';
import type { Pose } from './poses';

/** Movements any kin may use as they are. */
/** The way home shared by most movements: settles into the stance, or into a crouch while down is held. */
export function rest({ f, p, stance, out }: Play, home: number) {
  if (home > 0) {
    under.copy(out);
    if (f.prev & D) out.copy(grounded(p.coilA));
    else stance();
    layer.copy(out);
    blend(under, layer, home, out);
  }
  out.captured = true;
  out.free = false;
  out.look = home;
}
/** The axe heel (`leg`) and the two-fisted hammer: slow up, a breath at the top, down at once. */
export const crown =
  (leg: boolean) =>
  (x: Play): Cue => {
    const { f, m, p, stance, time, out } = x;
    const top = m.startup * 0.62,
      after = f.t - m.startup,
      down = clamp((f.t - m.startup + 4) / 4.5) ** 2;
    if (f.t < top) {
      stance();
      under.copy(out);
      tmp.copy(grounded(p.crownW));
      blend(under, tmp, ease(clamp(f.t / top)), out);
    } else {
      under.copy(grounded(p.crownW));
      blend(under, grounded(p.crown), down + (after > 0 ? 0.1 * Math.sin(clamp(after / 8) * Math.PI) : 0), out);
    }
    if (after >= 0) out.root.y -= 0.07 * Math.exp(-after / 4);
    else if (f.t > top) {
      tilt.setFromAxisAngle(Z, 0.02 * Math.sin(time * 60));
      out.q[1].premultiply(tilt);
    }
    rest(x, ease(clamp((after / (m.active + m.recovery) - 0.42) / 0.58)));
    if (leg) out.plant[1] = after < 5 ? 0 : 1;
    return { key: 'crown', soft: 5 };
  };
/** Blows from the middle of a string. The coil is short, because the blow before it has already turned the body; contact is held, then the way home. `sink`: how far the legs give under it. */
export const link =
  (sink: number) =>
  (x: Play): Cue => {
    const { f, m, p, out } = x;
    const id = f.move,
      wind = m.startup * 0.5,
      after = f.t - m.startup,
      kick = id === 'knee' || id === 'flick',
      go = clamp((f.t - wind) / (m.startup - wind)) ** 1.8;
    // Past the mark, back onto it: the body has to catch its own weight.
    const over = after > 0 ? 0.1 * Math.sin(clamp(after / 7) * Math.PI) - (kick ? 0.55 * ease(clamp((after - m.active) / 7)) : 0) : 0;
    under.copy(grounded(p[id + 'W']));
    blend(under, grounded(p[id]), go + over, out);
    if (after >= 0 && !kick) out.root.y -= sink * Math.exp(-after / 4) * Math.cos(after * 0.5);
    if (id === 'knee') out.root.y += 0.05 * go * (1 - clamp(after / 8)); // up on the toes of the standing leg
    rest(x, ease(clamp((after / (m.active + m.recovery) - 0.46) / 0.54)));
    if (kick || id === 'stamp') out.plant[1] = (kick ? after < m.active + 6 : after < 0) ? 0 : 1;
    return { key: id, soft: Math.min(4.5, m.startup * 0.5) };
  };
/** The feet take their places in the stance while the body above them does something else. */
export function footed([front, back, heel]: Manner['feet'], out: Shape) {
  out.captured = true;
  out.free = false;
  out.based = 1;
  out.base[0] = front;
  out.base[1] = back;
  out.heel[0] = 0;
  out.heel[1] = heel;
  out.plant[0] = out.plant[1] = 1;
}
/** Out of the sky and into the floor: the legs give, then the body rises into its stance. */
export function alight({ f, m, stance, out }: Play, pose: Pose): Cue {
  const late = f.t - m.startup - m.active,
    home = ease(clamp((late / m.recovery - 0.4) / 0.6));
  under.copy(grounded(pose));
  under.root.y -= 0.1 * Math.exp(-late / 3) * Math.cos(late * 0.7);
  if (home > 0) {
    layer.copy(under);
    stance();
    tmp.copy(out);
    under.copy(layer);
    blend(under, tmp, home, out);
  } else out.copy(under);
  out.captured = true;
  out.free = false;
  out.look = home;
  return { key: 'dive:land', soft: 2.4 };
}
/**
 * The finale outside its scene: the freeze, the opening attack, and what is left once the last blow has fallen.
 * `coil` shapes the gathering, `strike` is the attack, `after` the pose when it has landed or missed.
 */
export const opening =
  (own: { coil(x: Play, go: number): void; soft?: number; strike(x: Play): void; landed: string; missed: string; roar?: boolean }) =>
  (x: Play): Cue => {
    const { f, m, p, stance, time, out } = x,
      st = stageOf(m, f.t),
      late = f.t - m.startup - m.active,
      home = ease(clamp((late / m.recovery - 0.5) / 0.5));
    if (st === 0) {
      own.coil(x, clamp((f.t - m.startup * 0.4) / (m.startup * 0.6)));
      out.look = 0;
      return { key: 'finale:0', soft: own.soft ?? 7 };
    }
    if (st === 1 && !f.touched) {
      own.strike(x);
      return { key: 'finale:1', soft: 2 };
    }
    under.copy(grounded(f.touched && f.lastHit < f.t ? p[own.landed] : p[own.missed]));
    if (own.roar && f.touched) {
      tilt.setFromAxisAngle(Z, 0.03 * Math.sin(time * 40));
      under.q[3].multiply(tilt);
    }
    if (home > 0) {
      stance();
      layer.copy(out);
      blend(under, layer, home, out);
    } else out.copy(under);
    out.captured = true;
    out.free = false;
    out.look = home;
    return { key: 'finale:2', soft: 4 };
  };
/** The whole body trembles with what it gathers. */
export const tremble = ({ f, time, out }: Play) => quake(out, 1, f.t ? 0 : 0.035 * Math.sin(time * 74));
/** Parts of a finale scene: a held pose, or a moment of a captured clip. */
export const still = ({ out }: Scene, q: Pose, key: string, soft: number): Cue => {
  out.copy(fromPose(q));
  out.look = 0;
  return { key: `act:${key}`, soft };
};
export const clip = ({ out }: Scene, name: ClipName, frame: number, key: string, soft: number, jaw: number): Cue => {
  sample(name, frame, out);
  out.root.x = out.root.z = 0;
  out.jaw = jaw;
  return { key: `act:${key}`, soft };
};
/** The legs take the body again after a leap back. */
export function caught({ p, out, feet }: Walk): Cue {
  out.copy(grounded(p.settle));
  footed(feet, out);
  out.look = 0.5;
  return { key: 'backdash:1', soft: 3 };
}
/** One whole turn backwards through the given poses, `end` ticks long. */
export function tumble(x: Walk, end: number, keys: readonly (readonly [number, string])[]): Cue {
  const {
    f: { t },
    p,
    out,
  } = x;
  if (t >= end) return caught(x);
  through(
    t,
    keys.map(([at, name]) => [at, p[name]] as const),
    false,
    out,
  );
  roll(360 * ease(clamp((t - 1) / (end - 1))), out);
  out.look = 0;
  out.free = true;
  out.captured = false;
  out.loose = true;
  out.plant[0] = out.plant[1] = 0;
  return { key: 'backdash', soft: 2.6 };
}
