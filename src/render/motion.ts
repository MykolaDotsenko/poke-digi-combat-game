import * as THREE from 'three/webgpu';
import raw from '../assets/moves.json';
import { kin, row, type ByKin } from '../cast';
import type { CharId, Fighter, Move } from '../sim/types';
import { D } from '../sim/types';
import { STILL } from '../sim/finale';
import { CHARS } from '../sim/chars';
import { moveOf, stageOf } from '../sim/world';
import { POSES, type Joint, type Pose } from './poses';

/** Every joint turns relative to its parent, measured from the body standing at ease and facing right. */
export const JOINTS = ['hips', 'spine', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'] as const;
export const PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14];
const N = JOINTS.length, RAD = Math.PI / 180;
/** Index of the same joint on the other side. */
const TWIN = [0, 1, 2, 3, 7, 8, 9, 4, 5, 6, 13, 14, 15, 10, 11, 12];

interface Clip { n: number; key: number; q: Float32Array; root: Float32Array; foot: Float32Array }
const ints = (s: string, k: number) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return Float32Array.from(new Int16Array(u.buffer), (v) => v / k); };
export type ClipName = keyof typeof raw;
const CLIPS = Object.fromEntries(Object.entries(raw).map(([k, c]) => [k, { n: c.n, key: c.key, q: ints(c.q, 32767), root: ints(c.root, 8192), foot: ints(c.foot, 8192) }])) as Record<ClipName, Clip>;

/** One evaluated moment of the body. */
export class Shape {
  readonly q = Array.from({ length: N }, () => new THREE.Quaternion());
  /** Forward, up, sideways, in leg lengths; `up` counts from a straight-legged stand. */
  readonly root = new THREE.Vector3();
  /** Ankle height above rest for the left and right foot, in leg lengths. */
  readonly foot = [0, 0];
  /** 1 = this foot carries weight. */
  readonly plant = [1, 1];
  jaw = 0; squint = 0;
  /** Captured clips know the height of the hips; posed ones are set on the ground by their feet. */
  captured = false; push = 0; lift = 0; free = false;
  /** How firmly the eyes hold the opponent; 0 lets the head go where the pose puts it. */
  look = 1;
  /** Sideways bend of each tail joint, degrees. */
  tail = 0;
  /** Turning over on the floor: the height comes from `lift` alone, not from the lowest foot. */
  loose = false;
  /** How far a loose body lies on the floor: 1 = flat on its back, 0 = hips at standing height. */
  flat = 0;
  /** Where the feet stand while the body moves over them: forward of the fighter, in leg lengths, and how firmly (0..1). */
  readonly base = [0, 0]; based = 0;
  /** Lifted heels, degrees; the toes stay down. */
  readonly heel = [0, 0];
  copy(o: Shape) { o.q.forEach((q, i) => this.q[i].copy(q)); this.root.copy(o.root); for (const i of [0, 1]) { this.foot[i] = o.foot[i]; this.plant[i] = o.plant[i]; this.base[i] = o.base[i]; this.heel[i] = o.heel[i]; } this.based = o.based; Object.assign(this, { jaw: o.jaw, squint: o.squint, captured: o.captured, push: o.push, lift: o.lift, free: o.free, look: o.look, tail: o.tail }); return this; }
}

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
/** Spherical blend that may run past the end: that is the overshoot of a heavy blow. */
function toward(a: THREE.Quaternion, b: THREE.Quaternion, t: number, out: THREE.Quaternion) {
  if (t <= 1) return out.copy(a).slerp(b, Math.max(0, t));
  qb.copy(a).invert().premultiply(b); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w);
  const an = 2 * Math.acos(Math.min(1, qb.w)), s = Math.sqrt(Math.max(1e-9, 1 - qb.w * qb.w));
  return out.setFromAxisAngle(ax.set(qb.x / s, qb.y / s, qb.z / s), an * (t - 1)).multiply(b);
}
const ax = new THREE.Vector3();

function sample(name: ClipName, frame: number, out: Shape) {
  const c = CLIPS[name], f = Math.max(0, Math.min(c.n - 1.001, frame)), i = Math.floor(f), t = f - i, j = Math.min(c.n - 1, i + 1);
  for (let k = 0; k < N; k++) out.q[k].fromArray(c.q, (i * N + k) * 4).slerp(qa.fromArray(c.q, (j * N + k) * 4), t);
  const m = (a: Float32Array, w: number, o: number) => a[i * w + o] * (1 - t) + a[j * w + o] * t;
  out.root.set(m(c.root, 3, 0), m(c.root, 3, 1), m(c.root, 3, 2));
  for (const s of [0, 1]) { out.foot[s] = m(c.foot, 2, s); out.plant[s] = 1 - Math.min(1, Math.max(0, (out.foot[s] - .16) / .12)); }
  Object.assign(out, { jaw: 0, squint: 0, captured: true, push: 0, lift: 0, free: false });
}

/** Turns a hand-made pose (near and far limbs, degrees) into joint turns for a body facing right. */
const posed = new Map<Pose, Shape>();
function fromPose(p: Pose): Shape {
  let s = posed.get(p);
  if (s) return s;
  s = new Shape();
  JOINTS.forEach((j, i) => {
    const m = /^(arm|fore|hand|leg|shin|foot)(L|R)$/.exec(j), near = m?.[2] === 'R', key = (m ? m[1] + (near ? 'N' : 'F') : j) as Joint, side = near ? 'N' : 'F', at = (k: string) => p.j[k as Joint]?.[0] ?? 0;
    let v = p.j[key] ?? [0];
    if (m?.[1] === 'foot' && !p.j[key]) v = [-(at('hips') + at('leg' + side) + at('shin' + side))];
    const [z, x = 0, y = 0] = v, sg = near ? 1 : -1;
    s!.q[i].setFromEuler(m ? eu.set(-sg * x * RAD, sg * -y * RAD, z * RAD, 'ZXY') : eu.set(x * RAD, -y * RAD, z * RAD, 'ZXY'));
  });
  s.jaw = p.j.jaw?.[0] ?? 0; s.squint = p.squint ?? 0; s.push = p.push ?? 0; s.lift = p.lift ?? 0; s.free = !!p.free;
  const lifted = (n: 'N' | 'F') => (p.free || p.up === n || p.j[`foot${n}`] ? 0 : 1);
  s.plant[0] = lifted('F'); s.plant[1] = lifted('N');
  posed.set(p, s); return s;
}
function blend(a: Shape, b: Shape, t: number, out: Shape) {
  for (let i = 0; i < N; i++) toward(a.q[i], b.q[i], t, out.q[i]);
  const u = Math.max(0, Math.min(1, t)), m = (x: number, y: number) => x + (y - x) * u;
  out.root.copy(a.root).lerp(b.root, u); for (const i of [0, 1]) { out.foot[i] = m(a.foot[i], b.foot[i]); out.plant[i] = m(a.plant[i], b.plant[i]); out.base[i] = m(a.base[i], b.base[i]); out.heel[i] = m(a.heel[i], b.heel[i]); } out.based = m(a.based, b.based);
  Object.assign(out, { jaw: m(a.jaw, b.jaw), squint: m(a.squint, b.squint), captured: false, push: m(a.push, b.push), lift: m(a.lift, b.lift), free: u > .5 ? b.free : a.free });
}

/** Captured strikes. `rate` speeds a clip up for quick animals; `sink` bends the knees. */
/** The limb that lands each blow, on a body facing right. Moves that hit upwards or with the whole body only lunge. */
export const LIMB: ByKin<'armL' | 'armR' | 'legL' | 'legR' | 'body'> = {
  lynx: { light: 'armL', light2: 'armR', heavy: 'legR', low: 'armR', sweep: 'legR', lift: 'body', shot: 'armR', rush: 'legR', airLight: 'armR', airHeavy: 'legL', dive: 'legR', crown: 'legR', lunge: 'legR', knee: 'body', flick: 'legR', hook: 'legR', fang: 'armR' },
  drake: { light: 'armL', light2: 'armR', heavy: 'armR', low: 'armR', lift: 'body', rush: 'body', rise: 'body', sweep: 'body', airLight: 'armR', crown: 'body', lunge: 'body', elbow: 'body', butt: 'body', stamp: 'legR', tail: 'body', blast: 'armR' },
  crane: { light: 'armL', light2: 'armR', heavy: 'legR', low: 'legR', sweep: 'legR', lift: 'body', shot: 'armR', rush: 'body', airLight: 'armR', airHeavy: 'legR', dive: 'legR', crown: 'body', lunge: 'legR', reply: 'armR', wing: 'armR', step: 'legR', scrape: 'legR', whirl: 'body', pierce: 'body', super: 'armR' },
};
interface Strike { clip: ClipName; from: number; to: number; rate?: number; jaw?: number; travel?: number }
const STRIKES: ByKin<Strike> = {
  lynx: {
    light: { clip: 'jab', from: 8, to: 26, travel: .6 }, light2: { clip: 'cross', from: 3, to: 30, travel: .8 },
    heavy: { clip: 'roundhouse', from: 10, to: 62, jaw: -20, travel: .35 }, lift: { clip: 'backflip', from: 0, to: 46, jaw: -18, travel: .12 },
    shot: { clip: 'lunge', from: 8, to: 62, jaw: -24, travel: .3 }, rush: { clip: 'spinkick', from: 6, to: 42, jaw: -20, travel: .1 },
    low: { clip: 'low', from: 6, to: 44, travel: .3 }, airLight: { clip: 'cross', from: 2, to: 28, travel: 0 },
    rise: { clip: 'uppercut', from: 8, to: 52, jaw: -28, travel: 0 }, airHeavy: { clip: 'jumpkick', from: 26, to: 62, jaw: -18, travel: 0 },
  },
  drake: {
    light: { clip: 'jabK', from: 10, to: 30, travel: .6 }, light2: { clip: 'crossK', from: 3, to: 34, travel: .8 },
    heavy: { clip: 'overhand', from: 6, to: 58, jaw: -26, travel: .8 }, lift: { clip: 'uppercut', from: 4, to: 52, jaw: -30, travel: .5 },
    low: { clip: 'low', from: 4, to: 44, travel: .3 }, airLight: { clip: 'crossK', from: 2, to: 32, travel: 0 }, airHeavy: { clip: 'slam', from: 34, to: 104, jaw: -28, travel: 0 },
  },
  // The crane moves by hand-made poses alone: `quiet` below.
  crane: {},
};

const tilt = new THREE.Quaternion(), un = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), under = new Shape(), layer = new Shape();
/** A hand-made pose that can be mixed with captured clips: its hip height follows from the bend of its legs. */
function grounded(p: Pose): Shape {
  const at = (k: Joint) => p.j[k]?.[0] ?? 0, tall = (s: 'N' | 'F') => { const a = at('hips') + at(`leg${s}`); return (Math.cos(a * RAD) + Math.cos((a + at(`shin${s}`)) * RAD)) / 2; };
  layer.copy(fromPose(p)); layer.root.set(0, Math.max(tall('N'), tall('F')) - 1, 0); return layer;
}
/** Kordrak's horn charge: dig in, sprint with the head down, toss the victim off the horns, or skid to a halt. */
function charge(f: Fighter, m: { startup: number; active: number; recovery: number }, p: Record<string, Pose>, stance: () => void, out: Shape) {
  const go = clamp((f.t - m.startup * .45) / (m.startup * .5)), late = f.t - m.startup - m.active, c = CLIPS.run;
  sample('run', (Math.max(0, f.t - m.startup * .45) * 1.9 + 4) % (c.n - 1), out);
  // The trunk leans into the run while the legs keep their stride.
  tilt.setFromAxisAngle(Z, -14 * RAD); un.copy(out.q[0]).invert().multiply(qa.copy(tilt).invert()).multiply(out.q[0]);
  out.q[0].premultiply(tilt); for (const i of [10, 13]) out.q[i].premultiply(un);
  const low = fromPose(p.rush); for (let i = 1; i < 10; i++) out.q[i].slerp(low.q[i], .88);
  out.root.x = 0; out.root.z = 0; out.root.y -= .05; out.jaw = -8; out.look = 0;
  if (go < 1) { under.copy(out); blend(grounded(p.rushW), under, ease(go), out); }
  const hit = f.touched ? f.t - f.lastHit : -1;
  if (hit > 0) { const u = clamp(hit / 6); blend(out, grounded(p.toss), (1 - (1 - u) ** 3) * (1 + .12 * Math.sin(clamp((hit - 4) / 7) * Math.PI)), out); }
  else if (late > -2 && !f.touched) blend(out, grounded(p.skid), ease(clamp((late + 2) / 6)), out);
  const home = clamp((late / m.recovery - .42) / .58);
  if (home > 0) { under.copy(out); stance(); layer.copy(out); blend(under, layer, ease(home), out); }
  out.captured = true; out.free = false; out.look = home;
}

/** Kordrak's tail sweep: one whole turn on the spot. The tail comes last and hardest, like the end of a whip. */
function whirl(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape) {
  const coil = m.startup * .5, hit = m.startup + 1, turn = (t: number) => t < coil ? -42 * ease(clamp(t / coil)) : t < hit ? -42 + 262 * clamp((t - coil) / (hit - coil)) ** 1.6 : 220 + 140 * (1 - (1 - clamp((t - hit) / 12)) ** 2);
  const yaw = turn(f.t), speed = yaw - turn(f.t - 1), open = clamp((f.t - coil) / 4), home = ease(clamp((f.t - hit - 9) / (m.active + m.recovery - 10)));
  const high = f.move === 'tail';
  under.copy(grounded(high ? p.tailW : p.sweepW)); blend(under, grounded(high ? p.tail : p.sweep), open, out);
  if (home > 0) { under.copy(out); if (f.prev & D) out.copy(grounded(p.coilA)); else stance(); layer.copy(out); blend(under, layer, home, out); }
  spun.setFromAxisAngle(ax.set(0, 1, 0), yaw * RAD); out.q[0].premultiply(spun);
  out.root.x = out.root.z = 0; out.plant[0] = out.plant[1] = yaw > 300 || yaw < 20 ? 1 : 0;   // the feet let go of the floor while they pivot
  out.captured = true; out.free = false; out.look = home; out.tail = -Math.min(34, speed) * .62; out.jaw = -34 * (1 - home);
}
const spun = new THREE.Quaternion();
/** Kordrak's stomp: the knee comes up slowly, the foot comes down at once. */
function stomp(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape) {
  const down = clamp((f.t - m.startup + 4) / 4) ** 2, after = f.t - m.startup, home = ease(clamp((after / (m.active + m.recovery) - .45) / .55));
  under.copy(grounded(p.riseW)); blend(under, grounded(p.rise2), down, out);
  if (after >= 0) out.root.y -= .09 * Math.exp(-after / 5) * Math.cos(after * .6);   // the legs take the shock
  if (home > 0) { under.copy(out); stance(); layer.copy(out); blend(under, layer, home, out); }
  out.captured = true; out.free = false; out.look = home;
}

/** Zivra's sweep: she drops onto her hands and one paw, and the long leg comes round at floor height. */
function scythe(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape) {
  const coil = m.startup * .34, hit = m.startup + 1, turn = (t: number) => t < coil ? 34 * ease(clamp(t / coil)) : t < hit ? 34 - 224 * clamp((t - coil) / (hit - coil)) ** 1.5 : -190 - 170 * (1 - (1 - clamp((t - hit) / 12)) ** 2);
  const yaw = turn(f.t), speed = Math.abs(yaw - turn(f.t - 1)), home = ease(clamp((f.t - hit - 7) / (m.active + m.recovery - 8)));
  under.copy(grounded(p.sweepW)); blend(under, grounded(p.sweep), clamp((f.t - 1) / (coil + 1)), out);
  if (home > 0) { under.copy(out); if (f.prev & D) out.copy(grounded(p.coilA)); else stance(); layer.copy(out); blend(under, layer, home, out); }
  spun.setFromAxisAngle(ax.set(0, 1, 0), yaw * RAD); out.q[0].premultiply(spun);
  out.root.x = out.root.z = 0; out.plant[0] = out.plant[1] = home > .5 ? 1 : 0;
  out.captured = true; out.free = false; out.look = home; out.tail = Math.min(34, speed) * .4; out.jaw = -26 * (1 - home);
}
/** Blows out of the sky. Zivra turns over once and comes down heel first; Kordrak rolls up and falls as a burning wheel. */
function plunge(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const heavy = kin(f.char) === 'drake', late = f.t - m.startup - m.active;
  if (late >= 0 && f.y === 0) {
    const home = ease(clamp((late / m.recovery - .4) / .6)); under.copy(grounded(heavy ? p.pound : p.land));
    under.root.y -= .1 * Math.exp(-late / 3) * Math.cos(late * .7);
    if (home > 0) { layer.copy(under); stance(); tmp.copy(out); under.copy(layer); blend(under, tmp, home, out); } else out.copy(under);
    out.captured = true; out.free = false; out.look = home; return { key: 'dive:land', soft: 2.4 };
  }
  let roll: number;
  if (heavy) {
    blend(fromPose(p.air), fromPose(p.diveW), ease(clamp(f.t / 6)), out);
    roll = f.t < m.startup ? -190 * clamp(f.t / m.startup) ** 2 : -190 - (f.t - m.startup) * 31;
  } else {
    blend(fromPose(p.diveW), fromPose(p.dive), clamp((f.t - m.startup * .62) / (m.startup * .38)) ** 2, out);
    roll = -360 * ease(clamp(f.t / m.startup)); if (f.t > m.startup) roll = 1.6 * Math.sin(time * 70);
  }
  tilt.setFromAxisAngle(Z, roll * RAD); out.q[0].premultiply(tilt); out.free = true; out.captured = false; out.look = 0; out.plant[0] = out.plant[1] = 0;
  return { key: 'dive', soft: 3 };
}
/** Kordrak's fireball: the furnace fills, head thrown back, then the whole body throws the fire out and is kicked back by it. */
function spit(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape) {
  const after = f.t - m.startup, fill = ease(clamp(f.t / (m.startup * .7))), go = clamp((after + 3) / 3) ** 2, home = ease(clamp((after / (m.active + m.recovery) - .42) / .58));
  if (after < -3) { stance(); under.copy(out); blend(under, grounded(p.shotW), fill * (1 + .05 * Math.sin(time * 60) * fill), out); }
  else { under.copy(grounded(p.shotW)); blend(under, grounded(p.shot), go + (after > 0 ? -.3 * Math.sin(Math.min(after, 9) / 9 * Math.PI) * Math.exp(-after / 9) : 0), out); }
  if (home > 0) { under.copy(out); stance(); layer.copy(out); blend(under, layer, home, out); }
  out.captured = true; out.free = false; out.look = home;
}

/** The way home shared by the moves below: settles into the stance, or into a crouch while down is held. */
function rest(f: Fighter, p: Record<string, Pose>, stance: () => void, home: number, out: Shape) {
  if (home > 0) { under.copy(out); if (f.prev & D) out.copy(grounded(p.coilA)); else stance(); layer.copy(out); blend(under, layer, home, out); }
  out.captured = true; out.free = false; out.look = home;
}
/** The axe heel and the two-fisted hammer: slow up, a breath at the top, down at once. */
function crown(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const top = m.startup * .62, after = f.t - m.startup, down = clamp((f.t - m.startup + 4) / 4.5) ** 2;
  if (f.t < top) { stance(); under.copy(out); tmp.copy(grounded(p.crownW)); blend(under, tmp, ease(clamp(f.t / top)), out); }
  else { under.copy(grounded(p.crownW)); blend(under, grounded(p.crown), down + (after > 0 ? .1 * Math.sin(clamp(after / 8) * Math.PI) : 0), out); }
  if (after >= 0) out.root.y -= .07 * Math.exp(-after / 4);
  else if (f.t > top) { tilt.setFromAxisAngle(Z, .02 * Math.sin(time * 60)); out.q[1].premultiply(tilt); }
  rest(f, p, stance, ease(clamp((after / (m.active + m.recovery) - .42) / .58)), out);
  if (kin(f.char) === 'lynx') out.plant[1] = after < 5 ? 0 : 1;
  return { key: 'crown', soft: 5 };
}
/** Blows from the middle of a string. The coil is short, because the blow before it has already turned the body; contact is held, then the way home. */
function link(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  const id = f.move, wind = m.startup * .5, after = f.t - m.startup, kick = id === 'knee' || id === 'flick', go = clamp((f.t - wind) / (m.startup - wind)) ** 1.8;
  // Past the mark, back onto it: the body has to catch its own weight.
  const over = after > 0 ? .1 * Math.sin(clamp(after / 7) * Math.PI) - (kick ? .55 * ease(clamp((after - m.active) / 7)) : 0) : 0;
  under.copy(grounded(p[id + 'W'])); blend(under, grounded(p[id]), go + over, out);
  if (after >= 0 && !kick) out.root.y -= (kin(f.char) === 'drake' ? .07 : .045) * Math.exp(-after / 4) * Math.cos(after * .5);
  if (id === 'knee') out.root.y += .05 * go * (1 - clamp(after / 8));   // up on the toes of the standing leg
  rest(f, p, stance, ease(clamp((after / (m.active + m.recovery) - .46) / .54)), out);
  if (kick || id === 'stamp') out.plant[1] = (kick ? after < m.active + 6 : after < 0) ? 0 : 1;
  return { key: id, soft: Math.min(4.5, m.startup * .5) };
}
/** Zivra's spinning heel: she turns her back, and the leg opens over the last quarter of the circle. */
function pivot(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  const after = f.t - m.startup, u = clamp((f.t - 1) / (m.startup - 1)), turn = f.t < m.startup ? -360 * (u * u * (1.7 - .7 * u)) : -360 - 38 * (1 - Math.exp(-after / 4)), home = ease(clamp((after / (m.active + m.recovery) - .38) / .62));
  under.copy(grounded(p.hookW)); blend(under, grounded(p.hook), clamp((u - .62) / .34) ** 1.5 - .7 * ease(clamp((after - m.active - 1) / 7)), out);
  rest(f, p, stance, home, out);
  spun.setFromAxisAngle(ax.set(0, 1, 0), (after > 0 ? -360 + (turn + 360) * (1 - home) : turn) * RAD); out.q[0].premultiply(spun);
  out.root.x = out.root.z = 0; out.plant[1] = after < m.active + 8 ? 0 : 1; out.plant[0] = after < 0 ? 0 : 1; out.tail = u < 1 ? 16 * u : 0; if (!home) out.jaw = -34 * u;
  return { key: 'hook', soft: 3 };
}
/** The lightning step: coil, one flat streak through the opponent, a low stop with her back to them. */
function flit(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const st = stageOf(m, f.t), late = f.t - m.startup - m.active;
  if (st === 0) { out.copy(grounded(p.finaleW)); tilt.setFromAxisAngle(Z, .03 * Math.sin(time * 74)); out.q[1].premultiply(tilt); out.captured = true; out.look = 0; return { key: 'trick:0', soft: 4 }; }
  if (st === 1) { out.copy(fromPose(p.cut)); out.look = 0; return { key: 'trick:1', soft: 1.4 }; }
  out.copy(grounded(p.stop)); rest(f, p, stance, ease(clamp((late / m.recovery - .45) / .55)), out); return { key: 'trick:2', soft: 2.6 };
}
/** The breath of the furnace: ribs open, then the whole trunk leans into the stream and is rocked by it. */
function bellows(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  const n = f.t - m.startup, go = clamp((n + 3) / 3);
  if (n < -3) { stance(); under.copy(out); blend(under, grounded(p.inhale), ease(clamp(f.t / (m.startup - 4))) * 1.06, out); }
  else {
    under.copy(grounded(p.inhale)); blend(under, grounded(p.finale), go ** 2 * (1 + .05 * Math.sin(f.t * 1.9)), out);
    if (n > 0 && n < m.active) { tilt.setFromAxisAngle(Z, .07 * Math.sin(n * .5)); out.q[3].multiply(tilt); }
  }
  rest(f, p, stance, ease(clamp((n - m.active - 4) / (m.recovery - 4))), out); return { key: 'trick', soft: 5 };
}
/** Out of the run: her long slide on one hip, his shoulder with the whole mountain behind it. */
function lunge(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  const late = f.t - m.startup - m.active;
  if (kin(f.char) === 'lynx') {
    if (late < 2) { out.copy(fromPose(p.lunge)); out.look = 0; return { key: 'lunge:0', soft: m.startup * .55 }; }
    out.copy(grounded(p.land)); rest(f, p, stance, ease(clamp((late / m.recovery - .4) / .6)), out); return { key: 'lunge:1', soft: 3.5 };
  }
  const c = CLIPS.run, go = clamp((f.t - m.startup + 5) / 5) ** 2;
  sample('run', (f.t * 2.1 + 10) % (c.n - 1), out); out.root.x = out.root.z = 0; under.copy(out);
  tmp.copy(grounded(p.lunge)); blend(under, tmp, go, out);
  if (f.t < m.startup + m.active && !f.touched) for (const i of [10, 11, 12, 13, 14, 15]) out.q[i].slerp(under.q[i], .55);   // the legs keep running under the shoulder
  if (!f.touched && late > 0) { under.copy(out); blend(under, grounded(p.skid), ease(clamp(late / 6)), out); }
  rest(f, p, stance, ease(clamp((late / m.recovery - .45) / .55)), out); return { key: 'lunge', soft: 4 };
}
/** Zivra's storm of claws. Every blow that lands starts the next one; the last goes up with the whole body. */
function storm(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const n = f.t - m.startup, all = m.multi![0], gap = m.multi![1], late = n - m.active;
  if (n < 0) { out.copy(grounded(p.finaleW)); tilt.setFromAxisAngle(Z, .03 * Math.sin(time * 74)); out.q[1].premultiply(tilt); out.captured = true; out.look = 0; return { key: 'super:0', soft: 6 }; }
  const k = f.nth ? f.nth - 1 : Math.floor(n / gap), done = f.nth >= all;
  if (done || late > 0) {
    out.copy(grounded(done ? p.superE : p.stop)); if (done) out.root.y += .05 * Math.sin(clamp((f.t - f.lastHit) / 10) * Math.PI);
    rest(f, p, stance, ease(clamp((late / m.recovery - .4) / .6)), out); if (done) out.look = 0; return { key: 'super:end', soft: 2 };
  }
  // Half a beat after a hit she is already winding into the next.
  const since = f.nth ? f.t - f.lastHit : n % gap, next = k + (since > gap * .45 ? 1 : 0), seq = [p.clawA, p.clawB, p.clawC], q = f.nth === all - 1 && since > gap * .45 ? p.riseW : seq[next % 3];
  out.copy(grounded(q)); out.captured = true; out.look = .3; return { key: `super:${next}`, soft: 2 };
}
/** Kordrak lifts a sun out of his own furnace and pushes it away with both hands. */
function dawn(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const after = f.t - m.startup, go = clamp((after + 4) / 5) ** 2;
  under.copy(grounded(p.superW)); blend(under, grounded(p.super), go + (after > 0 ? -.12 * Math.sin(clamp(after / 12) * Math.PI) : 0), out);
  if (after < 0) { tilt.setFromAxisAngle(Z, .025 * Math.sin(time * 48)); out.q[1].premultiply(tilt); }   // it is heavy
  rest(f, p, stance, ease(clamp((after / (m.active + m.recovery) - .5) / .5)), out); return { key: 'super', soft: 8 };
}
/** The crane's blows: a short coil, one straight line, a moment held at the end of it, and the slow way back to one leg. */
const KICKS = ['heavy', 'low', 'lift', 'step', 'scrape', 'lunge'];
function quiet(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const id = m.id, after = f.t - m.startup, all = m.active + m.recovery, home = ease(clamp((after / all - .5) / .5)), kick = KICKS.includes(id), hit = id === 'rise' ? p.rise2 : p[id], wind = p[id + 'W'] ?? p.windup;
  if (id === 'trick') {
    // Not a feather moves. Whoever breaks the silence pays for it.
    out.copy(grounded(p.still)); out.captured = true; out.plant[0] = 1; out.plant[1] = 0; out.based = 1; out.base[0] = .02; out.look = 1;
    rest(f, p, stance, ease(clamp((after - m.active - 6) / (m.recovery - 6))), out); return { key: id, soft: 4 };
  }
  if (id === 'whirl') {
    const u = clamp((f.t - 2) / (m.startup - 1)), turn = f.t < m.startup ? -360 * u * u * (1.6 - .6 * u) : -360 - 300 * (1 - Math.exp(-after / 5));
    under.copy(grounded(p.whirlW)); blend(under, grounded(p.whirl), clamp((u - .3) / .4), out); rest(f, p, stance, home, out);
    spun.setFromAxisAngle(ax.set(0, 1, 0), (after > 0 ? -720 + (turn + 720) * (1 - home) : turn) * RAD); out.q[0].premultiply(spun); out.root.x = out.root.z = 0; out.plant[0] = 1; out.plant[1] = home > .5 ? 1 : 0; return { key: id, soft: 3 };
  }
  if (id === 'super') {
    const n = after, total = m.multi![0], gap = m.multi![1], late = n - m.active;
    if (n < 0) { out.copy(grounded(p.superW)); out.captured = true; out.look = .6; return { key: 'super:0', soft: 6 }; }
    const k = f.nth ? f.nth - 1 : Math.floor(n / gap), done = f.nth >= total;
    if (done || late > 0) { out.copy(grounded(done ? p.superE : p.stop)); rest(f, p, stance, ease(clamp((late / m.recovery - .45) / .55)), out); if (done && late < 0) { out.look = 0; out.plant[1] = 0; } return { key: 'super:end', soft: 2 }; }
    // Out, and half way back, and out again: always the same line.
    const since = f.nth ? f.t - f.lastHit : n % gap, odd = (k + (since > gap * .5 ? 1 : 0)) % 2; out.copy(grounded(odd ? p.stabB : p.stabA)); out.captured = true; out.look = .4; return { key: `super:${k}:${odd}`, soft: 2.2 };
  }
  const slide = id === 'rush' || id === 'lunge', snap = clamp((after + (m.heavy ? 4 : 3)) / (m.heavy ? 4 : 3)) ** 2, held = after > 0 && !slide ? .07 * Math.sin(clamp(after / 7) * Math.PI) : 0;
  if (after < -4 && m.startup > 9) { stance(); under.copy(out); blend(under, grounded(wind), ease(clamp(f.t / (m.startup - 4))), out); }
  else { under.copy(grounded(wind)); blend(under, grounded(hit), snap + held, out); }
  if (id === 'rise' && after < 0 && f.t > 8) { tilt.setFromAxisAngle(Z, .018 * Math.sin(time * 58)); out.q[1].premultiply(tilt); }
  if (after >= 0 && !kick) out.root.y -= .04 * Math.exp(-after / 4) * Math.cos(after * .5);
  // The leg folds before it comes down.
  if (kick && after > m.active) { under.copy(out); blend(under, grounded(p.stepW), .6 * ease(clamp((after - m.active) / 8)), out); }
  rest(f, p, stance, home, out);
  if (kick || id === 'rush') { out.plant[1] = after < m.active + 6 ? 0 : 1; if (id === 'lift') out.root.y += .04 * snap * (1 - home); }
  if (id === 'crown' || id === 'rise') out.plant[1] = after < -1 && f.t > 4 ? 0 : 1;
  if (slide) out.look = after < m.active ? 0 : home;
  if (!home && m.heavy && after >= 0) out.jaw = Math.min(out.jaw, -10);
  return { key: id, soft: Math.min(5, m.startup * .55) };
}
/** One breath on one leg: the crane's stance. He puts the foot down as soon as anything has to be done. */
function wait(f: Fighter, p: Record<string, Pose>, time: number, out: Shape) {
  const up = f.state === 'idle' ? ease(clamp((f.t - 8) / 26)) : 0, a = time * 1.5, s = Math.sin(a), c = time % 9.4, nod = c < 1.3 ? Math.sin((c / 1.3) * Math.PI) ** 2 : 0;
  tmp.copy(grounded(p.standA)); blend(tmp, grounded(p.standB), up, out);
  // Wings balance the body: when one tip sinks the other rises.
  bend(out, 4, 4 * s, 5 * Math.cos(a)); bend(out, 7, -5 * s, 5 * Math.cos(a - .5)); bend(out, 6, 7 * Math.sin(a - .8)); bend(out, 9, -7 * Math.sin(a - .8)); bend(out, 1, 0, 1.6 * s);
  bend(out, 13, 4 * Math.sin(a * .7)); bend(out, 14, 5 * Math.sin(a * .7 - .6)); if (nod) { bend(out, 3, -9 * nod); bend(out, 4, 10 * nod); }
  out.root.x = .02 * s; out.root.z = 0; out.root.y += -.03 - .012 * Math.cos(a * 2);
  out.captured = true; out.free = false; out.based = 1; out.look = 1; out.jaw = out.squint = out.push = out.lift = 0; out.foot[0] = out.foot[1] = 0;
  out.base[0] = .34 - .30 * up; out.base[1] = -.36; out.heel[0] = out.heel[1] = 0; out.plant[0] = 1; out.plant[1] = up > .02 ? 0 : 1;
}
/** From the sky: her lightning thrown claw after claw, his whole body as a meteor. */
function sky(f: Fighter, m: Move, p: Record<string, Pose>, time: number, out: Shape): Cue {
  if (m.volley) {
    const i = m.volley.findIndex(([t]) => f.t < t + 2), last = m.volley[m.volley.length - 1][0];
    if (f.t > last + 4) { out.copy(fromPose(p.air)); return { key: 'comet:end', soft: 7 }; }
    if (f.t < m.volley[0][0] - 4) { blend(fromPose(p.air), fromPose(p.sky), 1 + .05 * Math.sin(time * 60), out); out.look = 0; return { key: 'comet:0', soft: 5 }; }
    const k = i < 0 ? m.volley.length - 1 : i; out.copy(fromPose(k % 2 ? p.cometB : p.cometA)); out.look = .3; return { key: `comet:${k + 1}`, soft: 2 };
  }
  const go = clamp((f.t - m.startup + 3) / 5);
  blend(fromPose(p.cometW), fromPose(p.comet), go ** 2 * (1 + .02 * Math.sin(time * 70)), out); out.free = true; out.captured = false; out.look = 0; out.plant[0] = out.plant[1] = 0;
  return { key: 'comet', soft: 5 };
}
/** Both fists in the crater; he straightens up slowly out of the smoke. */
function crater(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  out.copy(grounded(p.pound)); out.root.y -= .1 * Math.exp(-f.t / 4) * Math.cos(f.t * .6);
  rest(f, p, stance, ease(clamp((f.t / (m.startup + m.active + m.recovery) - .5) / .5)), out); return { key: 'crater', soft: 1.6 };
}

/** The finale outside its scene: the freeze, the opening attack, and what is left once the last blow has fallen. */
function opening(f: Fighter, m: Move, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const heavy = kin(f.char) === 'drake', st = stageOf(m, f.t), late = f.t - m.startup - m.active, home = ease(clamp((late / m.recovery - .5) / .5));
  if (st === 0) {
    // Gathering: the whole body trembles with it.
    const shake = f.t ? 0 : .035 * Math.sin(time * 74), go = clamp((f.t - m.startup * .4) / (m.startup * .6));
    if (heavy) { under.copy(grounded(p.finaleW)); tmp.copy(grounded(p.pound)); blend(under, tmp, go ** 2, out); out.captured = true; out.jaw = -30; }
    else if (kin(f.char) === 'crane') { under.copy(grounded(p.finaleW)); blend(under, grounded(p.rise2), go ** 2, out); out.captured = true; out.plant[1] = go > .6 ? 1 : 0; out.look = 0; return { key: 'finale:0', soft: 9 }; }
    else blend(fromPose(p.finaleW), fromPose(p.cut), go ** 2, out);
    tilt.setFromAxisAngle(Z, shake); out.q[1].premultiply(tilt); out.look = 0; return { key: 'finale:0', soft: 7 };
  }
  if (st === 1 && !f.touched) {
    if (heavy) { out.copy(grounded(p.pound)); out.captured = true; out.look = 0; return { key: 'finale:1', soft: 2 }; }
    if (kin(f.char) === 'crane') { out.copy(grounded(p.rise2)); out.captured = true; out.look = 0; return { key: 'finale:1', soft: 2 }; }
    out.copy(fromPose(p.cut)); return { key: 'finale:1', soft: 2 };
  }
  under.copy(grounded(f.touched && f.lastHit < f.t ? (heavy ? p.roar : p.land) : heavy ? p.skid : p.stop));
  if (heavy && f.touched) { tilt.setFromAxisAngle(Z, .03 * Math.sin(time * 40)); under.q[3].multiply(tilt); }
  if (home > 0) { stance(); layer.copy(out); blend(under, layer, home, out); } else out.copy(under);
  out.captured = true; out.free = false; out.look = home; return { key: 'finale:2', soft: 4 };
}
/** A throw as the picture needs it: the shared path of both bodies and whose part this is. */
export interface Hold { t: number; d: number; y: number; a: number; own: number; by: boolean; char: CharId }
/** Steps through poses keyed by tick, easing between neighbours. */
function through(t: number, keys: readonly (readonly [number, Pose])[], solid: boolean, out: Shape) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1], u = ease(clamp((t - t0) / (t1 - t0)));
  under.copy(solid ? grounded(a) : fromPose(a)); blend(under, solid ? grounded(b) : fromPose(b), u, out);
}
function grapple(h: Hold, p: Record<string, Pose>, time: number, out: Shape): Cue {
  const cat = kin(h.char) !== 'drake'; out.look = 0;
  if (h.by && kin(h.char) === 'crane') {
    // Every beat of the wings is one step higher; at the top he turns them both over.
    const beat = h.t > 8 && h.t < 30 ? .5 + .5 * Math.cos(((h.t - 10) / 8) * Math.PI * 2) : 0;
    through(h.t, [[0, p.grab], [8, p.gYank], [13, p.gBeatA], [29, p.gBeatA], [36, p.gTurn], [43, p.gTurn]], false, out); if (beat) { under.copy(out); blend(under, fromPose(p.gBeatB), beat, out); }
    out.free = true; out.look = 0; return { key: 'hold:by', soft: 4 };
  }
  if (h.by) {
    through(h.t, cat ? [[0, p.grab], [8, p.gYank], [17, p.gRoll], [25, p.gRoll], [31, p.gKick], [40, p.gKick]] : [[0, p.grab], [9, p.gScoop], [21, p.gPress], [38, p.gPress], [45, p.gSlam]], false, out);
    if (!cat && h.t > 20 && h.t < 39) { tilt.setFromAxisAngle(Z, .022 * Math.sin(time * 52)); out.q[1].premultiply(tilt); }   // the weight makes him tremble
    out.look = 0; return { key: 'hold:by', soft: 4 };
  }
  through(h.t, cat ? [[0, p.heldG], [12, p.heldG], [24, p.heldT], [40, p.heldB]] : [[0, p.heldG], [9, p.heldG], [22, p.heldB], [45, p.heldB]], false, out);
  tilt.setFromAxisAngle(Z, h.a * RAD); out.q[0].premultiply(tilt); out.free = true; out.plant[0] = out.plant[1] = 0;
  // Loose limbs lag behind the swing.
  const lag = Math.sin(h.t * .42) * 9 * RAD; for (const i of [4, 7, 10, 13]) { tilt.setFromAxisAngle(Z, i > 9 ? -lag : lag); out.q[i].multiply(tilt); }
  out.look = 0; return { key: 'hold:held', soft: 4 };
}
/** The attacker's part in a finale scene, tick by tick with src/sim/finale.ts. */
function act(char: CharId, t: number, p: Record<string, Pose>, time: number, out: Shape): Cue {
  const pose = (q: Pose, key: string, soft: number): Cue => { out.copy(fromPose(q)); out.look = 0; return { key: `act:${key}`, soft }; };
  const clip = (name: ClipName, frame: number, key: string, soft: number, jaw: number): Cue => { sample(name, frame, out); out.root.x = out.root.z = 0; out.jaw = jaw; return { key: `act:${key}`, soft }; };
  if (kin(char) === 'lynx') {
    if (t <= 45) {
      const c = [7, 18, 27, 35, 42], i = c.findIndex((h) => t <= h + 3), k = i < 0 ? 4 : i;
      return t >= c[k] - 4 ? pose(p.cut, `cut${k}`, 1.6) : pose(p.stop, `stop${k}`, 2.2);
    }
    if (t <= 66) { const c = clip('backflip', Math.max(0, 18 - (58 - t) * 1.3) + Math.max(0, t - 58) * 1.2, 'kick', 4, -26); if (t > 60) { out.plant[0] = out.plant[1] = 0; } return c; }
    if (t < 72) return pose(p.finaleW, 'coil', 3);
    if (t < 86) return pose(p.rise, 'up', 4);
    if (t < 103) { blend(fromPose(p.air), fromPose(p.sky), 1 + .05 * Math.sin(time * 60), out); out.look = 0; return { key: 'act:sky', soft: 5 }; }
    return pose(p.fall, 'fall', 3);
  }
  if (kin(char) === 'crane') {
    if (t < 6) return pose(p.rise2, 'touch', 4);
    if (t <= STILL[0]) return pose(p.skate, 'skate', 7);
    if (t < STILL[1]) { out.copy(fromPose(p.still)); out.look = 1; out.squint = .8; return { key: 'act:still', soft: 6 }; }
    if (t < 84) return pose(p.draw, 'pass', 1.4);
    if (t < 118) { const c = pose(p.still, 'after', 12); out.look = 0; out.squint = 1; return c; }
    return pose(p.finaleW, 'open', 7);
  }
  if (t <= 25) { const n = CLIPS.run.n - 1; return { ...clip('run', (t * 1.9) % n, 'run', 4, -20) }; }
  if (t <= 46) { const c = clip('slam', 80 - Math.max(0, 40 - t) * 2.4, 'hammer', 4, -36); out.look = 0; if (t > 38) { under.copy(out); blend(under, grounded(p.pound), clamp((t - 38) / 5), out); out.captured = true; } return c; }
  if (t <= 69) { under.copy(grounded(p.finaleW)); blend(under, grounded(p.pound), t < 48 ? 1 : t < 54 ? 1 - ease((t - 48) / 6) : clamp((t - 54) / 4) ** 2, out); out.captured = true; out.look = 0; return { key: 'act:pound', soft: 3 }; }
  if (t <= 84) return pose(p.backdash, 'hop', 4);
  if (t < 100) { blend(fromPose(p.idle), fromPose(p.inhale), 1 + .16 * clamp((t - 90) / 9), out); out.look = 0; return { key: 'act:inhale', soft: 6 }; }
  // The recoil of the furnace rocks the whole body.
  blend(fromPose(p.idle), fromPose(p.finale), 1 + .06 * Math.sin(t * 1.9), out); tilt.setFromAxisAngle(Z, .05 * Math.sin(t * .42)); out.q[3].multiply(tilt); out.look = 0; return { key: 'act:breath', soft: 3 };
}

const ease = (t: number) => t * t * (3 - 2 * t), clamp = (t: number) => Math.max(0, Math.min(1, t));
const tmp = new Shape();

const bend = (s: Shape, joint: number, z: number, x = 0) => s.q[joint].multiply(qa.setFromEuler(eu.set(x * RAD, 0, z * RAD, 'ZXY')));
/**
 * How each beast waits for its moment. Zivra stands side-on and springs on her toes, the lead claw drawing small circles
 * and now and then testing the distance. Kordrak sinks low, pours his weight from leg to leg and lets his open palms follow.
 */
function stand(heavy: boolean, p: Record<string, Pose>, time: number, out: Shape) {
  const T = time;
  if (!heavy) {
    const hop = Math.abs(Math.sin((T * Math.PI) / .44)) ** .8, w = .5 + .34 * Math.sin(T * 1.9) + .16 * Math.sin(T * 3.3 + 1), c = T % 5.3, jab = c < .3 ? Math.sin((c / .3) * Math.PI) ** 2 : 0;
    tmp.copy(fromPose(p.standA)); blend(tmp, fromPose(p.standB), w, out);
    const a = T * 4.1; bend(out, 4, 6 * Math.sin(a), 5 * Math.cos(a)); bend(out, 5, 9 * Math.sin(a + 1)); bend(out, 6, 8 * Math.sin(a + 2)); bend(out, 7, 3 * Math.sin(a + 2.4)); bend(out, 8, 4 * Math.sin(a + 3));
    if (jab) { const l = fromPose(p.light); for (const i of [2, 4, 5]) out.q[i].slerp(l.q[i], jab * .72); }
    out.root.set(-.06 + .12 * w + .06 * jab, -.15 + .05 * hop, 0);
    out.base[0] = .5; out.base[1] = -.48; out.heel[0] = 3 + 9 * hop; out.heel[1] = 22 + 12 * hop + 6 * w;
  } else {
    const a = T * 2.05, s = Math.sin(a), w = .5 + .5 * s, late = .5 + .5 * Math.sin(a - .9), c = T % 7.6, call = c < .95 ? Math.sin((c / .95) * Math.PI) ** .6 : 0;
    tmp.copy(fromPose(p.standA)); blend(tmp, fromPose(p.standB), w, out);
    // The arms come after the body: the wave starts in the feet.
    const A = fromPose(p.standA), B = fromPose(p.standB); for (let i = 4; i < 10; i++) out.q[i].copy(A.q[i]).slerp(B.q[i], late);
    bend(out, 4, 0, 11 * Math.cos(a - .9)); bend(out, 7, 0, -11 * Math.cos(a - .9)); bend(out, 6, 14 * Math.sin(a - 1.7)); bend(out, 9, -14 * Math.sin(a - 1.7)); bend(out, 3, 0, 4 * Math.cos(a));
    if (call) { const l = fromPose(p.standA); out.q[4].slerp(l.q[4], call); out.q[5].slerp(l.q[5], call); bend(out, 6, 34 * call * Math.sin(((c - .2) / .3) * Math.PI * 2)); }   // come closer
    out.root.set(-.06 + .11 * s, -.25 - .035 * Math.abs(s) ** 1.5, 0);
    out.base[0] = .5; out.base[1] = -.46; out.heel[0] = 26 * Math.max(0, -s - .15); out.heel[1] = 12 * Math.max(0, s - .4); out.tail = -9 * Math.sin(a - 1.3);
  }
  out.captured = true; out.free = false; out.based = 1; out.look = 1; out.jaw = 0; out.squint = 0; out.push = out.lift = 0; out.foot[0] = out.foot[1] = 0; out.plant[0] = out.plant[1] = 1;
}

const FEET = { lynx: [.5, -.48, 18], drake: [.5, -.46, 0], crane: [.34, -.36, 0] } as const;
/** The feet take their places in the stance while the body above them does something else. */
function footed(f: Fighter, out: Shape) { const [a, b, h] = FEET[kin(f.char)]; out.captured = true; out.free = false; out.based = 1; out.base[0] = a; out.base[1] = b; out.heel[0] = 0; out.heel[1] = h; out.plant[0] = out.plant[1] = 1; }
const roll = (deg: number, out: Shape) => { tilt.setFromAxisAngle(Z, deg * RAD); out.q[0].premultiply(tilt); };

/** A leap follows the speed of the body, not the clock: stretched on the way up, folded at the top, reaching for the floor. */
function leap(f: Fighter, p: Record<string, Pose>, time: number, out: Shape): Cue {
  const top = CHARS[f.char].jump, u = clamp((top - f.vy) / (2 * top)), way = Math.sign(f.vx) * f.facing, flip = kin(f.char) === 'lynx' && way !== 0 && f.airActions > 0;
  const fold = flip ? p.tuck : p.hang;
  if (u < .5) blend(fromPose(p.soar), fromPose(fold), ease(clamp((u - (flip ? .1 : .13)) / (flip ? .16 : .2))), out);
  else blend(fromPose(fold), fromPose(p.reach), ease(clamp((u - (flip ? .66 : .64)) / .2)), out);
  if (flip) { roll(-way * 360 * ease(clamp((u - .14) / .66)), out); out.look = 0; }
  else { const s = Math.sin(time * 9) * 5; bend(out, 4, 0, s); bend(out, 7, 0, -s); out.tail = 6 * Math.sin(time * 7); }
  out.captured = false; out.free = true; out.plant[0] = out.plant[1] = 0; return { key: 'air', soft: 5 };
}
/** The legs catch the fall and give it back: she drops onto one paw, he sinks with the whole mountain. */
function settle(f: Fighter, t: number, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  const heavy = kin(f.char) === 'drake', moving = f.state !== 'idle' ? 1.7 : 1, home = ease(clamp((t * moving - (heavy ? 5 : 3)) / (heavy ? 17 : 14)));
  stance(); under.copy(out); blend(grounded(p.settle), under, home, out); footed(f, out);
  out.root.y -= (heavy ? .1 : .07) * Math.exp(-t / 3.4) * Math.cos(t * .5); out.look = .4 + .6 * home; return { key: 'settle', soft: 3 };
}
/** Forward: her long low pounce with nothing on the ground, his drive with the shoulder ahead and the legs pumping. */
function dash(f: Fighter, p: Record<string, Pose>, stance: () => void, out: Shape): Cue {
  const t = f.t;
  if (kin(f.char) !== 'drake') {
    if (t < 3) { out.copy(grounded(p.gather)); out.captured = true; return { key: 'dash:0', soft: 2.6 }; }
    if (t < 10) { out.copy(fromPose(p.bound)); out.lift += .07 * Math.sin(clamp((t - 3) / 7) * Math.PI); out.look = 0; return { key: 'dash:1', soft: 3 }; }
    out.copy(grounded(p.brake)); footed(f, out); out.look = .6; return { key: 'dash:2', soft: 3 };
  }
  sample('run', (t * 2.1 + 10) % (CLIPS.run.n - 1), out); out.root.x = out.root.z = 0; under.copy(out); tmp.copy(grounded(p.drive));
  blend(under, tmp, 1, out); for (const i of [10, 11, 12, 13, 14, 15]) out.q[i].slerp(under.q[i], .7);
  out.root.y = Math.min(under.root.y, -.16); const slow = ease(clamp((t - 9) / 6));
  if (slow > 0) { under.copy(out); stance(); layer.copy(out); blend(under, layer, slow * .7, out); }
  out.captured = true; out.free = false; out.look = .5; out.tail = 5 * Math.sin(t * .8); return { key: 'dash', soft: 3.5 };
}
/** Back out of danger: she goes over her hands, he rolls over his shoulder. */
function retreat(f: Fighter, p: Record<string, Pose>, out: Shape): Cue {
  const t = f.t, heavy = kin(f.char) === 'drake', end = heavy ? 14 : 15;
  if (t >= end) { out.copy(grounded(p.settle)); footed(f, out); out.look = .5; return { key: 'backdash:1', soft: 3 }; }
  if (kin(f.char) === 'crane') {
    // One beat of both wings carries him back.
    through(t, [[0, p.sit], [3, p.over], [9, p.over], [15, p.whip]], false, out); out.look = .6; out.free = true; out.captured = false; out.plant[0] = out.plant[1] = 0; return { key: 'backdash', soft: 2.6 };
  }
  through(t, heavy ? [[0, p.sit], [4, p.ball], [11, p.ball], [15, p.sit]] : [[0, p.sit], [2, p.sit], [7, p.over], [9, p.over], [13, p.whip], [16, p.sit]], false, out);
  roll(360 * ease(clamp((t - 1) / (end - 1))), out);
  out.look = 0; out.free = true; out.captured = false; out.loose = true; out.plant[0] = out.plant[1] = 0; return { key: 'backdash', soft: 2.6 };
}

/** What the last blow did: 0 head, 1 body, 2 legs, 3 slammed flat by a throw; how hard; to which side; the turn of a flying body in degrees; ticks since it met the floor. */
export interface Blow { zone: number; hard: boolean; side: number; turn: number; landed: number }
const CALM: Blow = { zone: 1, hard: false, side: 1, turn: 0, landed: 99 };
const twist = (s: Shape, joint: number, y: number) => s.q[joint].multiply(qa.setFromAxisAngle(ax.set(0, 1, 0), y * RAD));

/** Struck on the feet. The body goes where the blow sends it, hangs there for a moment and gathers itself; a long stun leaves it swaying. */
function reel(f: Fighter, b: Blow, p: Record<string, Pose>, stance: () => void, time: number, out: Shape): Cue {
  const heavy = kin(f.char) === 'drake', zone = Math.min(2, b.zone), n = Math.max(9, f.stun), u = clamp(f.t / n), lost = n >= 40;
  const mass = b.hard ? 1 : heavy ? .84 : 1, k = u < .36 ? 1 + .22 * Math.sin((u / .36) * Math.PI) : 1 - ease((u - .36) / .64);
  stance(); under.copy(out);
  if (lost) {
    // Seeing stars: the hips draw a circle and the head rolls after them.
    const a = time * 3.4, w = ease(clamp((f.t - 7) / 12)), up = n < 90 ? ease(clamp((f.t - n + 14) / 14)) : 0; tmp.copy(grounded(p[`crash${zone}`])); layer.copy(fromPose(p.daze));
    blend(tmp, grounded(p.daze), w, out); bend(out, 1, 7 * Math.sin(a) * w, 8 * Math.cos(a) * w); bend(out, 3, 12 * Math.sin(a - .8) * w, 16 * Math.cos(a - .8) * w); bend(out, 4, 8 * Math.sin(a - 1.2) * w); bend(out, 7, 8 * Math.sin(a - 1.6) * w);
    out.root.x = .07 * Math.sin(a) * w; if (up) { tmp.copy(out); blend(tmp, under, up, out); }
    footed(f, out); out.look = up; return { key: `hit${f.combo}`, soft: 1.8 };
  }
  tmp.copy(grounded(p[`${b.hard ? 'crash' : 'ouch'}${zone}`])); blend(under, tmp, k * mass, out);
  const s = b.side * k * mass;
  if (zone === 0) { twist(out, 2, 16 * s); twist(out, 3, (b.hard ? 34 : 46) * s); bend(out, 3, 0, 14 * s); } else if (zone === 1) { twist(out, 2, 14 * s); bend(out, 3, -10 * k); } else bend(out, 0, 0, 7 * k);
  footed(f, out); if (b.hard) { out.base[1] -= .16 * k; out.heel[0] = zone === 0 ? 16 * k : 0; out.root.x -= .1 * k; }   // a step back to stay on the feet
  if (zone === 2) out.root.y -= (b.hard ? .1 : .05) * k;
  out.look = clamp(1 - k); out.squint = k > .3 ? 1 : 0; out.tail = -10 * s; return { key: `hit${f.combo}:${b.side}`, soft: b.hard ? 1.8 : 1.4 };
}
/** Off the feet: the body turns over with the speed the blow gave it, arms and legs come after. */
function flung(f: Fighter, b: Blow, p: Record<string, Pose>, time: number, out: Shape): Cue {
  if (b.zone === 3) { out.copy(fromPose(p.splat)); roll(90, out); }
  else {
    blend(fromPose(p[`fling${b.zone}`]), fromPose(p.drop), ease(clamp((60 - f.vy) / 130)), out);
    const a = time * 13; bend(out, 4, 9 * Math.sin(a)); bend(out, 7, 9 * Math.sin(a + 2)); bend(out, 10, 7 * Math.sin(a + 1)); bend(out, 13, 7 * Math.sin(a + 3)); twist(out, 2, 12 * b.side); roll(b.turn, out);
  }
  out.captured = false; out.free = true; out.look = 0; out.squint = 1; out.plant[0] = out.plant[1] = 0; return { key: b.zone === 3 ? 'flat' : `air${f.combo}`, soft: 3 };
}
/** Down: she bounces and comes to rest, he strikes the floor once and stays there. */
function fallen(f: Fighter, b: Blow, t: number, p: Record<string, Pose>, time: number, out: Shape): Cue {
  const heavy = kin(f.char) === 'drake', len = heavy ? 8 : 11, up = t < len ? Math.sin((t / len) * Math.PI) : 0, again = !heavy && t >= len && t < len + 7 ? Math.sin(((t - len) / 7) * Math.PI) : 0;
  tmp.copy(fromPose(p.splat)); blend(tmp, fromPose(p.lie), ease(clamp((t - len * .6) / 12)), out);
  if (up) { tmp.copy(out); blend(tmp, fromPose(p.drop), up * (heavy ? .35 : .6), out); }   // hands and feet strike the floor last
  bend(out, 2, 2.4 * Math.sin(time * (heavy ? 3 : 5)) * (f.state === 'ko' ? .4 : 1)); twist(out, 3, 14 * b.side);
  roll(90 - (heavy ? 3 : 9) * up + 4 * again, out); out.lift = (heavy ? .06 : .24) * up + .05 * again;
  out.captured = false; out.free = true; out.look = 0; out.squint = 1; out.plant[0] = out.plant[1] = 0; return { key: 'lie', soft: 1.6 };
}
function arise(f: Fighter, p: Record<string, Pose>, out: Shape): Cue {
  const heavy = kin(f.char) === 'drake', t = f.t, feet = heavy ? 13 : 12;
  if (t >= feet) { out.copy(grounded(p.settle)); footed(f, out); out.root.y -= .05 * Math.exp(-(t - feet) / 3); out.look = .6; return { key: 'getup:1', soft: 3 }; }
  const turn = heavy ? (t < 5 ? 90 - 46 * ease(t / 5) : 44 * (1 - ease(clamp((t - 5) / 6)))) : t < 5 ? 90 + 34 * ease(t / 5) : 124 - 130 * ease(clamp((t - 5) / 7));
  through(t, heavy ? [[0, p.lie], [5, p.riseA], [11, p.riseB], [13, p.riseB]] : [[0, p.lie], [5, p.riseA], [9, p.riseB], [13, p.riseB]], false, out); roll(turn, out);
  out.flat = 1 - ease(clamp((t - (heavy ? 3 : 5)) / (heavy ? 8 : 6))); out.loose = true;
  out.captured = false; out.free = true; out.look = 0; out.plant[0] = out.plant[1] = 0; return { key: 'getup', soft: 2.6 };
}

/** What the body should do right now. `key` changes when a new movement begins; `soft` = ticks the change takes to settle. */
export interface Cue { key: string; soft: number }
export function direct(f: Fighter, time: number, out: Shape, blow: Blow = CALM, scene = 0, hold?: Hold): Cue {
  out.loose = false; out.flat = 0; out.look = 1; out.tail = 0; out.based = 0; out.heel[0] = out.heel[1] = 0;
  if (hold) return grapple(hold, POSES[f.char], time, out);
  if (scene && f.state !== 'surging') return act(f.char, scene, POSES[f.char], time, out);
  const p = POSES[f.char], heavy = kin(f.char) === 'drake', m = moveOf(f), stance = (): void => (kin(f.char) === 'crane' ? wait(f, p, time, out) : stand(heavy, p, time, out));
  const pose = (q: Pose, soft: number, key: string): Cue => { out.copy(fromPose(q)); return { key, soft }; };
  if (m) {
    const st = stageOf(m, f.t), key = `${f.move}:${f.touched && f.move === 'throw' ? 1 : 0}`, back = clamp((f.t - m.startup - m.active) / m.recovery), s = row(STRIKES, f.char, f.move);
    if (f.move === 'finale') return opening(f, m, p, stance, time, out);
    if (kin(f.char) === 'crane' && f.y === 0 && !['sweep', 'dive', 'throw', 'comet'].includes(f.move!)) return quiet(f, m, p, stance, time, out);
    switch (f.move) {
      case 'crown': return crown(f, m, p, stance, time, out);
      case 'knee': case 'flick': case 'fang': case 'elbow': case 'butt': case 'stamp': case 'blast': return link(f, m, p, stance, out);
      case 'hook': return pivot(f, m, p, stance, out);
      case 'trick': return heavy ? bellows(f, m, p, stance, out) : flit(f, m, p, stance, time, out);
      case 'lunge': return lunge(f, m, p, stance, out);
      case 'super': return heavy ? dawn(f, m, p, stance, time, out) : storm(f, m, p, stance, time, out);
      case 'comet': return sky(f, m, p, time, out);
      case 'crater': return crater(f, m, p, stance, out);
    }
    if (heavy && (f.move === 'sweep' || f.move === 'tail')) { whirl(f, m, p, stance, out); return { key, soft: 4 }; }
    if (!heavy && f.move === 'sweep') { scythe(f, m, p, stance, out); return { key, soft: 3 }; }
    if (f.move === 'dive') return plunge(f, m, p, stance, time, out);
    if (heavy && f.move === 'shot') { spit(f, m, p, stance, time, out); return { key, soft: 6 }; }
    if (heavy && f.move === 'rise') { stomp(f, m, p, stance, out); return { key, soft: 6 }; }
    if (heavy && f.move === 'rush') { charge(f, m, p, stance, out); return { key, soft: 5 }; }
    if (s) {
      const c = CLIPS[s.clip], hit = c.key, rate = Math.max(1, Math.min(2.6, (hit - s.from) / m.startup)) * (s.rate ?? 1), hold = Math.min(m.active, 3) * .5;
      sample(s.clip, st === 0 ? hit - (m.startup - f.t) * rate : st === 1 ? hit + Math.min(f.t - m.startup, 3) * .5 : hit + hold + (s.to - hit - hold) * back ** 1.5, out);
      const start = c.root[Math.max(0, Math.round(hit - m.startup * rate)) * 3]; out.root.x = (out.root.x - start) * (s.travel ?? 1); out.root.z = 0;
      if (f.move === 'low') {
        // Down behind the fist: a low shoulder lets the arm run out flat instead of hanging. The other arm keeps guard.
        const w = Math.min(ease(clamp(f.t / m.startup)), 1 - ease(clamp((back - .35) / .65))), cover = fromPose(p.crouchGuard);
        out.root.y -= (heavy ? .3 : .18) * w; for (let i = 4; i < 7; i++) out.q[i].slerp(cover.q[i], .8 * w);
        tilt.setFromAxisAngle(Z, (heavy ? 17 : 12) * RAD * w); out.q[1].premultiply(tilt); out.q[2].premultiply(tilt);   // chest up, so heads do not meet
      }
      if (f.y > 0) { out.root.y = Math.min(out.root.y, 0); out.plant[0] = out.plant[1] = 0; out.free = true; }
      out.jaw = (s.jaw ?? -6) * (st === 0 ? clamp(f.t / m.startup) ** 2 : 1 - back);
      return { key, soft: Math.min(4, m.startup * .6) };
    }
    if (f.move === 'throw' && f.touched) {
      // Letting go: the heavy one straightens up from the slam, the cat springs from its back to its feet.
      const u = clamp((f.t - m.startup - m.active) / m.recovery);
      if (heavy) { under.copy(grounded(p.gSlam)); out.copy(under); }
      else { sample('getup', 26 + 98 * ease(clamp(u * 1.5)), out); out.root.x = out.root.z = 0; out.jaw = -20 * (1 - u); under.copy(out); }
      const home = ease(clamp((u - (heavy ? .22 : .6)) / (heavy ? .78 : .4)));
      if (home > 0) { stance(); layer.copy(out); blend(under, layer, home, out); }
      out.captured = true; out.free = false; out.look = home; return { key, soft: 5 };
    }
    const id = f.move === 'rise' ? 'rise2' : f.move, hit = f.move === 'throw' ? p.grab : p[id], wind = p[f.move + 'W'] ?? p.windup;
    const rest = f.y > 0 ? p.air : f.move === 'sweep' ? p.crouch : p.standA;
    if (st === 0) blend(fromPose(wind), fromPose(hit), clamp((f.t - m.startup * .5) / (m.startup * .5)) ** 2.4 * .92, out);
    else if (st === 1) { const u = f.t - m.startup; blend(fromPose(wind), fromPose(hit), .92 + .16 * Math.sin(clamp((u + 1) / 6) * Math.PI) + .08 * clamp(u / 4), out); }
    else blend(fromPose(hit), fromPose(rest), ease(clamp((back - .12) / .88)), out);
    return { key, soft: Math.min(5, m.startup * .7) };
  }
  switch (f.state) {
    case 'crouch': {
      const w = .5 + .5 * Math.sin(time * (heavy ? 2.1 : 3.4)); under.copy(grounded(p.coilA)); blend(under, grounded(p.coilB), w, out); footed(f, out);
      out.root.x = (heavy ? .05 : .06) * (w - .5); out.root.y -= .07 * Math.exp(-f.t / 4) * Math.cos(f.t * .5); out.look = .8; out.tail = heavy ? -6 * Math.cos(time * 2.1) : 0; return { key: 'crouch', soft: 5 };
    }
    case 'guard': case 'blockstun': {
      // A blocked blow shoves the body back; otherwise the guard breathes.
      const held = f.crouching ? p.crouchGuard : p.guard, jolt = f.state === 'blockstun' ? .34 * Math.exp(-f.t / 5) : 0;
      if (f.crouching) {
        // As low as the crouch itself, only the arms come up.
        const g = fromPose(p.coilG); out.copy(grounded(p.coilA)); for (let i = 4; i < 10; i++) out.q[i].copy(g.q[i]);
        out.root.y -= .05 * jolt; out.squint = .5; footed(f, out); if (jolt > .02) { bend(out, 1, 26 * jolt); bend(out, 2, 20 * jolt); }
        return { key: 'guardtrue', soft: 4 };
      }
      if (jolt > .02) blend(fromPose(held), fromPose(f.crouching ? p.crouch : p.hurtLow), jolt, out); else blend(fromPose(held), fromPose(f.crouching ? p.crouch : p.standA), .07 + .06 * Math.sin(time * 3.1), out);
      // The feet stay where the stance left them.
      if (!f.crouching) { out.based = 1; out.base[0] = .5; out.base[1] = heavy ? -.46 : -.48; out.heel[1] = heavy ? 0 : 18; }
      return { key: 'guard' + f.crouching, soft: 4 };
    }
    case 'prejump': return pose(p.prejump, 3, 'prejump');
    case 'air': return leap(f, p, time, out);
    case 'dash': return dash(f, p, stance, out);
    case 'backdash': return retreat(f, p, out);
    case 'hit': return reel(f, blow, p, stance, time, out);
    case 'launched': case 'ko': return f.state === 'ko' && f.y === 0 ? fallen(f, blow, blow.landed, p, time, out) : flung(f, blow, p, time, out);
    case 'down': return fallen(f, blow, f.t, p, time, out);
    case 'getup': return arise(f, p, out);
    case 'surging':
      if (scene) {
        // Ascension: gather, float up curled around the Core, break open, hang on the wings, come down.
        if (scene < 28) return pose(p.crouch, 9, 'rite0');
        const k = scene < 62 ? 0 : 1 - (1 - clamp((scene - 62) / 9)) ** 3, over = scene > 62 && scene < 84 ? .16 * Math.sin(((scene - 62) / 22) * Math.PI) : 0, down = ease(clamp((scene - 96) / 14));
        blend(fromPose(p.guard), fromPose(p.surge), k + over, out); blend(out, fromPose(p.crouch), scene < 62 ? .45 : down * .8, out);
        out.free = true; out.plant[0] = out.plant[1] = 0; if (scene < 62) out.squint = 1; else out.jaw = -34 * (1 - down);
        return { key: scene < 62 ? 'rite1' : 'rite2', soft: scene < 62 ? 9 : 2.5 };
      }
      if (f.form === 2) return pose(f.t < 9 ? p.crouch : p.idle, f.t < 9 ? 5 : 8, f.t < 9 ? 'touch' : 'ready');
      return pose(f.t < 8 ? p.crouch : p.surge, 7, f.t < 8 ? 'gather' : 'burst');
    case 'taunt':
      if (heavy) { sample('roar', f.t * 1.75, out); out.root.x = 0; out.jaw = -40 * ease(clamp((f.t - 14) / 12)); return { key: 'taunt', soft: 9 }; }
      return pose(f.t < 12 ? p.crouch : p.surge, 9, f.t < 12 ? 'gather' : 'burst');
    case 'win':
      if (kin(f.char) === 'crane') { blend(fromPose(p.idle), fromPose(p.win), ease(clamp(f.t / 40)), out); out.squint = f.t > 60 ? 1 : 0; bend(out, 3, -12 * ease(clamp((f.t - 50) / 40))); return { key: 'win', soft: 16 }; }   // and he is asleep
      if (heavy) { sample('roar', 40 + 14 * Math.sin(Math.min(f.t, 50) * .03) + 3 * Math.sin(time * 3), out); out.root.x = 0; out.jaw = -30 - 8 * Math.sin(time * 5); return { key: 'win', soft: 16 }; }
      blend(fromPose(p.win), fromPose(p.surge), .10 + .10 * Math.sin(time * 2.7), out); return { key: 'win', soft: 14 };
  }
  if (blow.landed < (heavy ? 22 : 17)) return settle(f, blow.landed, p, stance, out);
  stance();
  return { key: 'stance', soft: 9 };
}

/** Mirrors a body that faces right into one that faces left; the chest stays turned to the camera. */
export function mirror(s: Shape) {
  for (let i = 0; i < N; i++) if (TWIN[i] >= i) {
    const a = s.q[i], b = s.q[TWIN[i]]; tmp.q[0].copy(a);
    a.set(-b.x, -b.y, b.z, b.w); if (b !== a) b.set(-tmp.q[0].x, -tmp.q[0].y, tmp.q[0].z, tmp.q[0].w);
  }
  s.foot.reverse(); s.plant.reverse(); s.base.reverse(); s.heel.reverse(); s.root.z *= -1;
}
