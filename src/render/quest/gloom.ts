import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  float,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalLocal,
  normalView,
  normalWorld,
  positionLocal,
  positionWorld,
  smoothstep,
  transformNormalToView,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { gathered, pack, stretched, waiting } from '../../kin/wolf/pack';
import type { Flight } from '../avatar';
import { Avatar } from '../avatar';
import { leaping, type Herd } from '../herd';
import { toView } from '../lands/kit';
import type { Look } from '../look';
import type { Power } from '../skin/parts';
import type { Climate } from './climate';
import { glow } from './works';

/** What Nava is made of: darkness that carries, darkness that runs, a river that forgets, and souls that rise. */

type N = any;
type Dial = { value: number };

// ---- wolves without a pack ----

const legs = (z: number) => ({ armR: [z] as const, armL: [-z] as const, legR: [-z] as const, legL: [z] as const });
/** The muzzle to the sky; the mouth as wide as it goes; the brow on the paws. */
const howling: Flight = {
  at: [0, 0],
  pitch: 0,
  bones: { chest: [10], neck: [34], head: [26], ...legs(8), tail1: [-24], tail2: [-10], jaw: [-20] },
};
const gaping: Flight = {
  at: [0, 0],
  pitch: 0,
  bones: { chest: [-8], neck: [-2], head: [16], armR: [16], armL: [6], legR: [-14], legL: [2], tail1: [14], tail2: [12], jaw: [-46] },
};
const bowing: Flight = {
  at: [0, 0],
  pitch: 0,
  bones: {
    chest: [-22],
    neck: [-34],
    head: [2],
    armR: [44],
    armL: [36],
    fore: [-58],
    paw: [10],
    legR: [8],
    legL: [-6],
    tail1: [-26],
    tail2: [-8],
    jaw: [0],
  },
};
export interface Wolves {
  /** runs, leaps, stands */ run: Herd;
  /** howls, gapes, stands */ call: Herd;
  /** howls, and then lays down its head */ end: Herd;
}
/** One wolf in seven moments, frozen for the graphics card. */
export async function wolves(): Promise<Wolves> {
  const at = async (...herd: [Flight, Flight, Flight]) => (await Avatar.create({ ...pack, herd }, {} as Look, {} as Power, false)).herd!;
  const [run, call, end] = await Promise.all([at(gathered, stretched, waiting), at(howling, gaping, waiting), at(waiting, bowing, bowing)]);
  return { run, call, end };
}
export interface Dials {
  /** below zero it runs, 0..1 the two moments of its row, 2 the last one */ hold: Dial;
  pace: Dial;
  /** 0 = smoke in the shape of a wolf, 1 = it has a body */ firm: Dial;
  /** 0 = here, 1 = nowhere */ gone: Dial;
  flash: Dial;
  /** how much light it has drunk */ fed: Dial;
}
/** The coat of a shadow: ink that will not stay in its outline, until light gives it one. */
export function umbral(t: N, seed: number): THREE.MeshBasicNodeMaterial & { userData: Dials } {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }) as THREE.MeshBasicNodeMaterial & { userData: Dials },
    firm = uniform(0),
    gone = uniform(0),
    flash = uniform(0),
    fed = uniform(0),
    { hold, pace, body, turned } = leaping(seed),
    loose: N = (firm as N).oneMinus(),
    q: N = positionLocal,
    eye: N = smoothstep(5.5, 5.9, (attribute('uv', 'vec2') as N).y.oneMinus()),
    grey: N = (attribute('color', 'vec3') as N).dot(vec3(0.3, 0.55, 0.15)),
    n: N = normalView,
    rim: N = n.z.abs().oneMinus().clamp(0, 1),
    drift: N = mx_noise_float(q.mul(vec3(3.2, 4.6, 5)).add(vec3((t as N).mul(1.1), (t as N).mul(-1.3), seed))),
    fine: N = mx_noise_float(q.mul(vec3(9, 13, 13)).add(vec3((t as N).mul(1.9), (t as N).mul(-2.4), seed))),
    // it trails behind itself, more at the tail than at the nose
    tail: N = smoothstep(0.35, -0.9, q.x),
    torn: N = drift.mul(0.6).add(fine.mul(0.28)).add(0.62),
    out: N = gone.mul(1.35).add(loose.mul(tail.mul(0.3).add(0.12)));
  // the eyes stand out of the coat, or nobody would ever see them
  m.positionNode = body.add(turned.mul(eye).mul(0.011)).add(
    turned
      .mul(drift.mul(0.05).add(0.012))
      .add(vec3(drift.mul(-0.12).sub(0.05), fine.mul(0.05), 0).mul(tail))
      .mul(loose.mul(eye.oneMinus())),
  );
  m.normalNode = (transformNormalToView as unknown as (n: N) => N)(turned);
  const ink: N = mix(vec3(0.004, 0.004, 0.012), vec3(0.021, 0.021, 0.052), smoothstep(0.05, 0.5, grey)),
    coat: N = mix(vec3(0.018, 0.024, 0.075), vec3(0.11, 0.15, 0.33), smoothstep(0.12, 0.62, grey)),
    top: N = smoothstep(-0.2, 0.7, n.y),
    // what it has drunk runs through it in threads, and never through all of it at once
    vein: N = smoothstep(
      0.035,
      0,
      abs(
        mx_noise_float(
          q
            .mul(8)
            .add(fine.mul(0.35))
            .add(vec3(0, (t as N).mul(-0.5), seed)),
        ),
      ),
    ).mul(smoothstep(-0.05, 0.4, mx_noise_float(q.mul(2.6).add(vec3((t as N).mul(-0.9), 0, seed)))));
  m.colorNode = mix(
    mix(ink, coat, firm)
      .add(
        mix(vec3(0.2, 0.22, 0.6), vec3(0.42, 0.85, 1.15), firm)
          .mul(rim.pow(3.2))
          .mul(top.mul(0.9).add(0.16)),
      )
      .add(vec3(0.5, 0.9, 1.1).mul(vein).mul(fed).mul(1.5))
      .add(
        vec3(0.34, 0.26, 1)
          .mul(smoothstep(0.05, 0.005, torn.sub(out)))
          .mul(0.7),
      )
      .add(vec3(1, 1, 1.1).mul(flash).mul(rim.mul(0.6).add(0.5))),
    mix(vec3(2.1, 2.3, 3.2), vec3(2.8, 3, 3.2), firm),
    eye,
  );
  m.maskNode = torn.greaterThan(out).or(eye.greaterThan(0.5).and((gone as N).lessThan(0.93)));
  Object.assign(m.userData, { hold, pace, firm, gone, flash, fed });
  return m;
}

// ---- darkness and light one stands on ----

/** A slab of dark: `here` 0..1. Light eats it from the edges. */
export function murkstone(t: N, here: N) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }),
    w: N = positionWorld,
    rim: N = (normalView as N).z.abs().oneMinus().clamp(0, 1),
    up: N = smoothstep(0.55, 0.95, (normalWorld as N).y),
    roll: N = mx_fractal_noise_float(vec3(w.x.mul(1.1).add(t.mul(0.25)), w.y.mul(1.4).add(t.mul(0.4)), w.z.mul(1.5)), 3),
    thread: N = smoothstep(0.09, 0, abs(roll)),
    torn: N = mx_noise_float((positionLocal as N).mul(6))
      .mul(0.5)
      .add(0.5);
  m.positionNode = (positionLocal as N).add(
    (normalLocal as N)
      .mul(mx_noise_float((positionLocal as N).mul(2.6).add(vec3(0, t.mul(0.9), 0))).mul(0.05))
      .mul(smoothstep(-0.04, -0.3, (positionLocal as N).y)),
  );
  m.colorNode = vec3(0.01, 0.006, 0.03)
    .add(vec3(0.2, 0.15, 0.62).mul(rim.pow(2.6)).mul(0.6))
    .add(vec3(0.3, 0.26, 0.8).mul(thread).mul(up.mul(0.7).add(0.08)))
    .add(vec3(0.34, 0.3, 0.7).mul(up).mul(0.42))
    .add(
      vec3(0.7, 0.55, 1.4)
        .mul(smoothstep(0.12, 0, torn.sub((here as N).oneMinus().mul(1.15))))
        .mul((here as N).lessThan(0.98).select(float(1), float(0))),
    );
  m.maskNode = torn.greaterThan((here as N).oneMinus().mul(1.15).sub(0.02));
  return m;
}
/** Darkness that runs: smoke without a fire, one upright sheet `w` wide and `h` high with its foot at zero. */
export function murk(t: N, w: number, h: number, seed: number) {
  const k: Dial & N = uniform(0),
    m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    u: N = uv(),
    x: N = u.x.sub(0.5).mul(2),
    // smoke folds into itself: one noise bends the place where the next one is read
    bend: N = mx_noise_float(
      vec3(
        x
          .mul(1.1)
          .sub(t.mul(0.4))
          .add(seed * 3.1),
        u.y.mul(1.6).sub(t.mul(0.3)),
        t.mul(0.22),
      ),
    ),
    slow: N = mx_fractal_noise_float(
      vec3(
        x
          .mul(1.7)
          .add(bend.mul(1.1))
          .sub(t.mul(0.7))
          .add(seed * 1.7),
        u.y.mul(2.6).add(bend.mul(0.9)).sub(t.mul(0.6)),
        t.mul(0.35),
      ),
      5,
    ),
    away: N = x
      .mul(x)
      .add(u.y.mul(u.y).mul(1.02))
      .add(slow.mul(0.78))
      .div((k as N).max(0.05)),
    body: N = smoothstep(1.02, 0.5, away)
      .mul(smoothstep(1, 0.72, abs(x)))
      .mul(smoothstep(1, 0.8, u.y))
      // it lies on the ground without an edge
      .mul(smoothstep(0, 0.13, u.y.add(slow.mul(0.05)))),
    fold: N = smoothstep(0.02, 0.42, slow.add(bend.mul(0.25)));
  m.colorNode = mix(vec3(0.004, 0.003, 0.012), vec3(0.05, 0.042, 0.15), fold).add(
    vec3(0.17, 0.14, 0.48)
      .mul(smoothstep(0.62, 0.98, away))
      .mul(0.5),
  );
  m.opacityNode = body.clamp(0, 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
  mesh.renderOrder = 3;
  return { mesh, k };
}

// ---- souls ----

/** A column of souls that rise: threads of light that wind round one another. The sheet is 1 wide and 1 high, its foot at zero. */
export function rising(t: N, tall: number, seed: number) {
  const k: Dial & N = uniform(0.5),
    m = glow(),
    u: N = uv(),
    y: N = u.y.mul(tall),
    x: N = u.x.sub(0.5).mul(2),
    up: N = t.mul(2.6),
    fade: N = smoothstep(0, 0.1, u.y).mul(smoothstep(1, 0.72, u.y)),
    thread = (f: number, s: number): N =>
      smoothstep(
        0.075,
        0,
        abs(
          x.sub(
            y
              .mul(0.9 * s)
              .sub(t.mul(1.1))
              .add(f)
              .sin()
              .mul(0.58),
          ),
        ),
      ).mul(
        mx_noise_float(vec3(f, y.mul(0.55).sub(up.mul(0.8)), seed))
          .mul(0.8)
          .add(0.55)
          .clamp(0, 1),
      ),
    cell: N = vec2(x.mul(2.6).add(y.mul(0.5).sin().mul(0.5)), y.mul(1.5).sub(up)),
    bead: N = smoothstep(0.62, 0.8, mx_noise_float(vec3(cell.x.mul(1.7), cell.y.mul(1.1), seed + 4))),
    veil: N = mx_fractal_noise_float(vec3(x.mul(1.4), y.mul(0.42).sub(up.mul(0.5)), seed), 3)
      .mul(0.5)
      .add(0.5)
      .mul(smoothstep(1, 0.15, abs(x)));
  m.fog = false;
  m.colorNode = mix(vec3(0.16, 0.62, 0.95), vec3(0.85, 1.1, 1.15), thread(0, 1).add(bead).clamp(0, 1));
  m.opacityNode = thread(0, 1)
    .add(thread(2.1, -1))
    .add(thread(4.2, 0.7))
    .mul(0.55)
    .add(bead.mul(0.8))
    .add(veil.mul(0.3))
    .mul(fade)
    .mul(k)
    .clamp(0, 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m);
  mesh.renderOrder = 4;
  return { mesh, k };
}

// ---- the river in which everybody forgets ----

/** Still, dark and silver. Whatever falls on it draws slow rings, and lights hang in it that nobody has lit. */
export function lethe(t: N, clime: Climate, wide: number, deep: number) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true }),
    w: N = positionWorld,
    x: N = w.x.add(clime.origin),
    z: N = w.z,
    { first, last } = clime.mask(x),
    slow: N = mx_fractal_noise_float(vec3(x.mul(0.16).sub(t.mul(0.05)), z.mul(0.5), t.mul(0.05)), 4),
    fine: N = mx_noise_float(vec3(x.mul(0.8).sub(t.mul(0.12)), z.mul(3.4), t.mul(0.22))),
    // long threads of silver, drawn out by a current one does not see
    thread: N = smoothstep(0.075, 0, abs(slow.add(fine.mul(0.05)))),
    glint: N = smoothstep(0.34, 0.62, fine.add(slow.mul(0.6))),
    star: N = smoothstep(0.7, 0.82, mx_noise_float(vec3(x.mul(1.3).add(fine.mul(0.3)), z.mul(1.7), 7))),
    beat: N = mx_noise_float(vec3(x.mul(0.4), z.mul(0.4), t.mul(0.5)))
      .mul(0.5)
      .add(0.6),
    deepest: N = mix(mix(vec3(0.02, 0.018, 0.05), vec3(0.012, 0.045, 0.07), first), vec3(0.06, 0.1, 0.09), last),
    silver: N = mix(mix(vec3(0.34, 0.36, 0.62), vec3(0.2, 0.5, 0.62), first), vec3(1, 0.78, 0.42), last);
  m.colorNode = deepest;
  m.emissiveNode = deepest
    .mul(0.9)
    .add(silver.mul(thread.mul(0.5).add(glint.mul(0.22))))
    .add(
      mix(vec3(0.5, 0.75, 1.3), vec3(1.4, 1, 0.5), last)
        .mul(star)
        .mul(beat)
        .mul(0.8),
    );
  m.roughnessNode = float(0.14);
  m.normalNode = toView(vec3(slow.mul(0.12), 1, fine.mul(0.12)).normalize());
  m.opacityNode = smoothstep(-44, -24, z);
  m.envMapIntensity = 0.75;
  m.fog = false;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep, 24, 12).rotateX(-Math.PI / 2).translate(0, 0, 8.4 - deep / 2), m);
  o.renderOrder = -1;
  return o;
}
