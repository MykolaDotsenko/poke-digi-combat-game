import type { Look, Mood } from '../face/mood';
import {
  abs,
  float,
  floor,
  length,
  max,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalView,
  positionLocal,
  normalLocal,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import * as THREE from 'three/webgpu';
import { clock, type N } from '../fx/pool';
import type { Fx } from '../fx';
import type { Desk } from '../desk';

/** What the epic strikes are built from: bodies of light that grow along themselves, and a few curves of time. */

/** One moment of a strike. Metres; `x` ahead of the beast is positive, whichever way it faces: the whole group is mirrored. */
export interface Moment {
  /** ticks since the first blow was due; below zero it is still being raised */ n: number;
  /** 0..1: the pause in which its name is called */ calm: number;
  /** ticks between two blows, and the tick of the last one */ gap: number;
  end: number;
  /** distance to the opponent, and to the place that was marked, if any */ foe: number;
  foeY: number;
  mark: number;
  mouth: THREE.Vector3;
  hand: THREE.Vector3;
  time: number;
}
/** One tick of it, for sparks and dust: places are those of the ring here, not of the group. */
export interface Tick extends Moment {
  k: Desk;
  fx: Fx;
  d: 1 | -1;
  /** the beast, the opponent, the mark */ x: number;
  fx0: number;
  mx: number;
}
export interface Act {
  group: THREE.Object3D;
  pose(m: Moment): void;
  tick(t: Tick): void;
}
/** What the face of a beast says while it strikes like this. Every one has a way of its own: some roar, some smile, some only narrow their eyes. */
export interface Passion {
  /** while it draws its breath */ gather: Partial<Look>;
  /** when it calls the name */ shout: Partial<Look>;
  /** share of the pause after which it does, if not the usual one */ call?: number;
  /** at the blows */ blow: Partial<Look>;
  /** when it is done */ after: Partial<Look>;
  /** how it looks at such a strike of somebody else */ meets: Mood;
}
/** Share of the pause after which it calls: the camera is still at its face then. */
export const CALL = 0.2;
/** Which of the four it is: `calm` runs 0..1 through the pause, `n` counts from the first blow, `end` is the last. */
export const passion = (p: Passion, calm: number | undefined, n: number, end: number): Partial<Look> =>
  calm !== undefined ? (calm < (p.call ?? CALL) ? p.gather : p.shout) : n < 0 ? p.shout : n <= end + 8 ? p.blow : p.after;
/** The epic strike of one beast, all but its rules: src/cast/<name>/epic.ts. */
export interface Epic {
  /** Names of poses: how it gathers, how it swings back, and what the body does at every blow, in turn. */
  body: { gather: string; wind: string; blows: readonly string[]; hold?: boolean };
  face: Passion;
  /** height of the eye and distance while it happens; `ahead` moves it towards the opponent */ view?: {
    y?: number;
    z?: number;
    ahead?: number;
  };
  /** a strike that runs far beyond the opponent also lights the ring so many metres ahead */ beam?: number;
  make(kit: Kit): Act;
}
export interface Paint {
  core: string;
  mid: string;
  deep: string;
}
export type Dial = N & { value: number };
export const dial = (v = 0): Dial => uniform(v) as Dial;

export const clamp = (t: number) => Math.max(0, Math.min(1, t));
export const ease = (t: number) => t * t * (3 - 2 * t);
/** quick at first, slow at the end */ export const out3 = (t: number) => 1 - (1 - clamp(t)) ** 3;
/** hits its mark with some weight left over */
export const back = (t: number) => {
  const u = clamp(t) - 1;
  return 1 + 2.2 * u ** 3 + 1.2 * u ** 2;
};
/** 0..1 from tick `a` on, `len` ticks long */ export const ramp = (n: number, a: number, len: number) => clamp((n - a) / len);
/** 1 at once, and dies away */ export const after = (n: number, a: number, len: number) => (n < a ? 0 : Math.exp(-(n - a) / len));

/** A body along a curve, its section an ellipse of the given half axes. uv.y runs along it, 0 at the root. */
export function loft(pts: readonly (readonly [number, number, number?])[], r: (t: number) => number, flat = 1, seg = 40, sides = 10) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z))),
    p: number[] = [],
    u: number[] = [],
    ix: number[] = [],
    t = new THREE.Vector3(),
    side = new THREE.Vector3(),
    up = new THREE.Vector3(),
    z = new THREE.Vector3(0, 0, 1),
    x = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const s = i / seg,
      o = c.getPointAt(s),
      w = r(s);
    c.getTangentAt(s, t);
    side.crossVectors(t, Math.abs(t.z) > 0.94 ? x : z).normalize();
    up.crossVectors(side, t);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2,
        cs = Math.cos(a) * w,
        sn = Math.sin(a) * w * flat;
      p.push(o.x + side.x * cs + up.x * sn, o.y + side.y * cs + up.y * sn, o.z + side.z * cs + up.z * sn);
      u.push(j / sides, s);
      if (i < seg && j < sides) {
        const q = i * (sides + 1) + j;
        ix.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** A flat mark, bent like a claw: from `a` to `b`, bulging by `bend`, as wide as `w` in the middle. */
export function sickle(a: readonly [number, number], b: readonly [number, number], bend: number, w: number, seg = 36) {
  const p: number[] = [],
    u: number[] = [],
    ix: number[] = [],
    dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy),
    nx = -dy / l,
    ny = dx / l;
  for (let i = 0; i <= seg; i++) {
    const s = i / seg,
      bow = Math.sin(s * Math.PI) * bend,
      h = w * Math.sin(Math.PI * s ** 0.8) ** 0.9 * 0.5,
      x = a[0] + dx * s + nx * bow,
      y = a[1] + dy * s + ny * bow;
    p.push(x - nx * h, y - ny * h, 0, x + nx * h, y + ny * h, 0);
    u.push(0, s, 1, s);
    if (i < seg) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  return g;
}
/** A flat outline given a body with worn edges. */
export function plate(pts: readonly (readonly [number, number])[], deep: number, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), {
    depth: deep,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 12,
  });
  g.translate(0, 0, -deep / 2);
  return g;
}

export interface Flesh {
  /** 0..1: how much of it is there, from the root on */ grow?: Dial;
  /** 0..1: how much has gone again, from the root on */ gone?: Dial;
  /** brightness of the veins that run through it, and their size */ veins?: number;
  scale?: number;
  /** how fast they run */ flow?: number;
  /** how light the body is in itself: 0 a dark shape with a bright edge, 1 light all through */ lit?: number;
  /** how rough the borders between its tones are */ grain?: number;
  /** anything painted on it, 0..1 */ mark?: N;
  flash?: Dial;
}
/** What makes the bodies of one strike. They fade together, and one breath of light goes through all of them. */
export class Kit {
  readonly fade = dial(0);
  readonly root = new THREE.Group();
  constructor(readonly paint: Paint) {}
  c = (h: string, k = 1) => {
    const c = new THREE.Color(h).multiplyScalar(k);
    return vec3(c.r, c.g, c.b);
  };
  mesh(g: THREE.BufferGeometry, m: THREE.Material, order = 3) {
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = order;
    return o;
  }
  private raw(o: THREE.MeshBasicNodeMaterialParameters) {
    return new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, fog: false, ...o });
  }
  private along({ grow, gone }: Flesh): N {
    let k: N = float(1);
    const at: N = uv().y.add(mx_noise_float(vec3(uv().mul(9), 3)).mul(0.03));
    if (grow) k = k.mul(smoothstep(0, 0.05, grow.mul(1.1).sub(at)));
    if (gone) k = k.mul(smoothstep(0, 0.08, at.sub(gone.mul(1.12)).add(0.04)));
    return k;
  }
  /** A solid body of the element: painted in three flat tones, with a hot edge and veins of light running through it. */
  body(f: Flesh = {}, paint = this.paint) {
    const m = this.raw({ depthWrite: true }),
      { veins = 1, scale = 2.2, flow = 0.7, lit = 0.35, grain = 0.22 } = f,
      p: N = positionLocal.mul(scale),
      facing: N = abs(normalView.z),
      rim: N = smoothstep(0.62, 0.12, facing),
      n: N = mx_fractal_noise_float(vec3(p.x, p.y.sub(clock.mul(flow)), p.z), 3),
      up: N = normalView.y.mul(0.5).add(0.5).add(n.mul(grain)),
      // two folds of noise meet only here and there, so the light runs in threads, not in spots
      thread: N = mx_noise_float(vec3(p.x.mul(2.6), p.y.mul(2.6).sub(clock.mul(flow * 2)), p.z.mul(2.6))),
      line: N = smoothstep(0.07, 0.0, abs(n))
        .mul(smoothstep(-0.05, 0.3, thread))
        .mul(veins);
    let c: N = mix(this.c(paint.deep, 0.16 + lit * 0.5), this.c(paint.deep, 0.6 + lit * 0.6), smoothstep(0.42, 0.5, up));
    c = mix(c, this.c(paint.mid, 0.7 + lit * 0.5), smoothstep(0.68, 0.74, up).mul(0.35 + lit * 0.65));
    if (f.mark) c = mix(c, this.c(paint.core, 1.5), f.mark);
    c = c
      .add(this.c(paint.mid, 1.2).mul(line))
      .add(this.c(paint.mid, 1.5).mul(rim))
      .add(this.c(paint.core, 0.9).mul(rim.pow(3)));
    if (f.flash) c = c.add(mix(this.c(paint.mid, 0.9), this.c(paint.core, 0.9), f.flash).mul(f.flash));
    m.colorNode = c;
    m.opacityNode = this.along(f).mul(this.fade);
    m.alphaTest = 0.03;
    return m;
  }
  /** Light around a body: the same shape a little fatter, seen from the inside. */
  halo(thick: number, k = 0.5, f: Flesh = {}, c = this.paint.mid) {
    const m = this.raw({ side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending });
    m.positionNode = positionLocal.add(normalLocal.mul(thick));
    m.colorNode = this.c(c, 1.2);
    m.opacityNode = smoothstep(0, 0.9, abs(normalView.z)).pow(1.6).mul(k).mul(this.along(f)).mul(this.fade);
    return m;
  }
  /** A cut in the air: white inside, coloured towards its edges. */
  tear(f: Flesh, k = 1) {
    const m = this.raw({ depthWrite: false, blending: THREE.AdditiveBlending }),
      x: N = abs(uv().x.sub(0.5)).mul(2),
      n: N = mx_noise_float(vec3(uv().x.mul(3), uv().y.mul(26).sub(clock.mul(6)), 1));
    m.colorNode = mix(
      this.c(this.paint.core, 2),
      mix(this.c(this.paint.mid, 1.5), this.c(this.paint.deep, 1.3), smoothstep(0.45, 0.95, x)),
      smoothstep(0.1, 0.42, x),
    );
    m.opacityNode = smoothstep(1, 0.72, x.add(n.mul(0.16)))
      .mul(this.along(f))
      .mul(this.fade)
      .mul(k);
    return m;
  }
  /** Something that streams along itself: fire of a breath, water, wind. `thin` 0..1 = how much of it is holes. */
  stream(
    f: Flesh & { thin?: number; wind?: readonly [round: number, along: number]; speed?: number; soft?: number },
    paint = this.paint,
    add = true,
  ) {
    const m = this.raw({ depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }),
      { thin = 0.4, wind = [3, 2], speed = 3, soft = 1 } = f,
      u: N = uv(),
      a: N = u.x.mul(Math.PI * 2),
      n: N = mx_fractal_noise_float(vec3(a.cos().mul(wind[0]), a.sin().mul(wind[0]), u.y.mul(wind[1] * 4).sub(clock.mul(speed))), 4)
        .mul(0.5)
        .add(0.5),
      facing: N = abs(normalView.z),
      v: N = smoothstep(thin * 0.7, thin * 0.7 + 0.42, n.add(facing.mul(0.22)));
    m.colorNode = mix(
      this.c(paint.deep, 1.1),
      mix(this.c(paint.mid, 1.35), this.c(paint.core, 1.8), smoothstep(0.62, 0.95, v)),
      smoothstep(0.1, 0.6, v),
    );
    m.opacityNode = v
      .mul(mix(float(1), smoothstep(0, 0.7, facing), soft))
      .mul(smoothstep(0, 0.04, u.y))
      .mul(smoothstep(1, 0.86, u.y))
      .mul(this.along(f))
      .mul(this.fade);
    return m;
  }
  /** A flat sheet of light with whatever is drawn on it, 0..1. */
  sheet(draw: N, c = this.paint.mid, k = 1, add = true) {
    const m = this.raw({ depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.colorNode = mix(this.c(c, 1.4), this.c(this.paint.core, 1.7), smoothstep(0.7, 1.3, draw));
    m.opacityNode = max(draw, 0).min(1).mul(k).mul(this.fade);
    return m;
  }
  dispose() {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
  }
}

/**
 * The painted air behind a strike: brush strokes that run out from the beast, drawn anew twelve times a second as in an old film.
 * `on` how much of the arena it hides, `rays` how strong the strokes are, `flash` 1 = one bare colour, the picture of the blow itself.
 */
export class Veil {
  readonly mesh: THREE.Mesh;
  readonly on = dial(0);
  readonly rays = dial(0);
  readonly flash = dial(0);
  readonly at: N = uniform(new THREE.Vector2(0.5, 0.4));
  readonly deep: N = uniform(new THREE.Color());
  readonly mid: N = uniform(new THREE.Color());
  constructor() {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }),
      q: N = uv().sub(this.at),
      p: N = vec3(q.x.mul(2), q.y, 0),
      r: N = length(p),
      way: N = p.div(r.max(0.001)),
      beat: N = floor(clock.mul(12)).mul(1.7),
      n: N = mx_noise_float(vec3(way.x.mul(15), way.y.mul(15), beat)).add(
        mx_noise_float(vec3(way.x.mul(41), way.y.mul(41), beat)).mul(0.6),
      ),
      stroke: N = smoothstep(0.12, 0.3, n.add(r.mul(0.34)).sub(0.12)).mul(smoothstep(0.05, 0.2, r)),
      glow: N = smoothstep(0.55, 0, r);
    let c: N = mix(this.deep.mul(0.1), this.deep.mul(0.42), glow);
    c = mix(c, mix(this.mid.mul(0.8), this.deep.mul(0.9), smoothstep(0.1, 0.75, r)), stroke.mul(this.rays));
    c = c.add(this.mid.mul(glow.pow(2)).mul(this.rays).mul(0.28));
    m.colorNode = mix(c, this.mid.mul(1.1).add(0.35), this.flash.mul(stroke.mul(0.6).oneMinus()));
    m.opacityNode = max(this.on, this.flash).mul(max(smoothstep(0, 0.1, uv().y), this.flash));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(44, 22), m);
    this.mesh.renderOrder = -1;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
}
