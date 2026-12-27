import * as THREE from 'three/webgpu';
import { abs, attribute, float, mix, mx_noise_float, sin, smoothstep, uniform, varying, vec2, vec3 } from 'three/tsl';
import { dice, toView } from '../lands/kit';
import { gale } from '../quake';
import { dapple, gust, type Climate } from './climate';
import { groundAt, reliefOf, wanderOf, type Relief } from './terrain';

/**
 * Grass, wheat and flowers. There are only as many of them as fit in front of the camera: whoever is left behind on one side
 * comes up again on the other, on the ground that is there.
 */
type N = any;
/** Everything that moves the grass. */
export interface Breath {
  t: N;
  /** the last heavy blows */ blows: N;
  /** where both stand: x and height of the first, x and height of the second */ feet: N;
}
export class Grass {
  readonly group = new THREE.Group();
  private at: N = uniform(0);
  private spread: N = uniform(34);
  private many: { mesh: THREE.InstancedMesh; all: number }[] = [];
  constructor(
    b: Breath,
    land: Relief,
    private clime: Climate,
    blades = 11000,
  ) {
    this.group.add(this.blades(b, land, Math.round(blades * 2.2)), this.flowers(b, land, 900));
  }
  /** Follows the camera; `wide` = how many metres one sees at the way. */
  follow(x: number, wide: number) {
    this.at.value = x;
    this.spread.value = Math.max(26, wide * 2.5);
  }
  /** Share of it that is drawn; a weak device gives up blades before it gives up flowers. */
  lush(k: number) {
    this.many.forEach(({ mesh, all }, i) => (mesh.count = Math.round(all * (i || k === 1 ? k : k * 0.45))));
  }
  /** Where the blade with these numbers stands now: x along the level, the height of the ground, how much of it is covered. */
  private place(land: Relief, seat: N) {
    const wide: N = this.spread,
      from: N = this.at.sub(wide.mul(0.5)),
      u: N = from.add(seat.x.sub(from.div(wide)).fract().mul(wide)),
      z: N = seat.y,
      g: N = groundAt(land, u);
    return {
      u,
      z,
      x: u.add(wanderOf(u, z)) as N,
      y: g.x.add(reliefOf(u, z)) as N,
      cover: smoothstep(0.6, 0.95, z.greaterThan(0).select(g.y.min(g.z), g.y)).mul(
        g.w.max(smoothstep(-3.2, -2.4, z).mul(smoothstep(2.2, 1.6, z))),
      ) as N,
    };
  }
  private seats(n: number, rnd: () => number, z: () => number) {
    const at = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) at.set([rnd(), z(), rnd(), rnd()], i * 4);
    return new THREE.InstancedBufferAttribute(at, 4);
  }
  /** What bends everything that grows: gusts, blows and feet. */
  private lean({ t, blows, feet }: Breath, x: N, z: N, up: N): N {
    const wind: N = gust(t, x.add(this.clime.origin), z),
      flick: N = sin(t.mul(5).add(x.mul(7)).add(z.mul(5))).mul(0.05),
      push: N = wind.mul(0.62).add(flick).mul(up.mul(up)).mul(-0.55);
    let lean: N = vec2(push, push.mul(0.12)).add(
      gale(blows, vec3(x, 0, z))
        .mul(up)
        .mul(0.85),
    );
    for (const [fx, fy] of [
      [feet.x, feet.y],
      [feet.z, feet.w],
    ]) {
      const away: N = vec2(x.sub(fx), z),
        d: N = away.length().max(0.05);
      lean = lean.add(
        away
          .div(d)
          .mul(smoothstep(1.6, 0.3, d))
          .mul(smoothstep(1.2, 0, fy))
          .mul(up)
          .mul(0.34),
      );
    }
    return lean;
  }
  private blades(b: Breath, land: Relief, n: number) {
    const g = new THREE.BufferGeometry(),
      rnd = dice(7);
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-0.5, 0, 0, 0.5, 0, 0, -0.4, 0.4, 0.05, 0.4, 0.4, 0.05, -0.24, 0.78, 0.16, 0.24, 0.78, 0.16, 0, 1, 0.3],
        3,
      ),
    );
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(7).fill([0, 0.8, 0.6]).flat(), 3));
    g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
    // it grows in tufts, some fourteen blades from one root; most of them stand behind the way, a few in front of it
    const seats = this.seats(n, rnd, () => -0.45 - rnd() ** 1.6 * 21);
    for (const [every, off, many, spread, where] of [
      [2, 1, 11, 0.004, () => -0.5 - rnd() ** 1.7 * 14],
      [6, 0, 17, 0.0045, () => 0.75 + rnd() * 4.2],
    ] as const)
      for (let i = off, x = 0, z = 0, k = 0; i < n; i += every) {
        if (k++ % many === 0) [x, z] = [rnd(), where()];
        const a = rnd() * 6.283,
          r = rnd() ** 0.7;
        seats.setXY(i, x + Math.cos(a) * r * spread, z + Math.sin(a) * r * 0.11);
        // the outer blades of a tuft are shorter and fall outwards
        seats.setZ(i, rnd() * (1 - r * 0.5));
        seats.setW(i, (a / 6.283 + 1.25) % 1);
      }
    g.setAttribute('seat', seats);
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.85 }),
      mesh = new THREE.InstancedMesh(g, m, n),
      q: N = attribute('position', 'vec3'),
      seat: N = attribute('seat', 'vec4'),
      up: N = q.y,
      { u, x, y, z, cover } = this.place(land, seat),
      real: N = u.add(this.clime.origin),
      w = this.clime.mask(real),
      { growth } = this.clime.plan,
      clump: N = mx_noise_float(vec3(real.mul(0.55), z.mul(0.8), 2))
        .mul(0.5)
        .add(0.5),
      path: N = smoothstep(0.35, 1.5, abs(z)),
      front: N = z.greaterThan(0).select(float(0.62), float(1)),
      far: N = smoothstep(6, 18, z.negate()),
      long: N = growth
        .long(w, clump, seat.z, smoothstep(0.7, 2.1, abs(z)))
        .mul(seat.w.mul(0.6).add(0.6))
        .mul(path.mul(0.8).add(0.2))
        .mul(front)
        .mul(far.mul(0.5).add(1))
        .mul(cover),
      turn: N = seat.w.mul(6.283),
      ear: N = smoothstep(0.62, 0.8, up).mul(growth.ears(w)).mul(1.7).add(1),
      thick: N = seat.z.mul(0.013).add(0.014).add(far.mul(0.03)).mul(ear),
      lean: N = this.lean(b, x, z, up),
      side: N = q.x.mul(thick),
      deep: N = q.z.mul(long);
    m.positionNode = vec3(
      x.add(side.mul(turn.cos())).add(deep.mul(turn.sin())).add(lean.x),
      y.add(up.mul(long)).sub(lean.length().mul(0.28)),
      z.add(side.mul(turn.sin()).negate()).add(deep.mul(turn.cos())).add(lean.y),
    );
    const wind: N = gust(b.t, real, z),
      dry: N = mx_noise_float(vec3(real.mul(0.4), z.mul(0.5), 4))
        .mul(0.5)
        .add(0.5),
      { soil } = this.clime.plan,
      // it comes out of the turf without a seam: the same colour at the root, its own at the tip
      root: N = mix(growth.root(w), soil.turf(w, wind), 0.8),
      tip: N = growth.tip(w, dry),
      own: N = seat.x
        .mul(977)
        .fract()
        .mul(0.4)
        .add(0.8)
        .mul(soil.crowns ? dapple(b.t, real, z, soil.crowns) : 1);
    m.colorNode = varying(
      mix(root, tip, up.mul(up.mul(0.5).add(0.5)))
        .mul(wind.mul(0.5).add(0.72))
        .mul(own) as N,
    ) as N;
    // sunlight comes through the upper half of a blade
    m.emissiveNode = varying(tip.mul(up.mul(up)).mul(wind.mul(0.5).add(0.3)).mul(0.16) as N) as N;
    m.normalNode = toView(vec3(0, 1, 0.35).normalize());
    m.envMapIntensity = 0.6;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.many.push({ mesh, all: n });
    return mesh;
  }
  /** Flowers: which ones and when, the climate tells. */
  private flowers(b: Breath, land: Relief, n: number) {
    const rnd = dice(31),
      pos: number[] = [],
      /** 0 = heart, 0..1 = along a petal, 2 = stem */ along: number[] = [],
      idx: number[] = [],
      add = (x: number, y: number, z: number, k: number) => {
        pos.push(x, y, z);
        along.push(k);
        return along.length - 1;
      },
      P = 5;
    // five round petals, each with a fold in the middle and its edges lifted
    for (let i = 0; i < P; i++) {
      const a = (i / P) * Math.PI * 2,
        at = (out: number, across: number, y: number) =>
          add(Math.cos(a) * out - Math.sin(a) * across, y, Math.sin(a) * out + Math.cos(a) * across, out),
        q = [
          [0.12, 0, 0.02],
          [0.55, -0.34, 0.24],
          [0.6, 0, 0.12],
          [0.55, 0.34, 0.24],
          [0.9, -0.27, 0.3],
          [1, 0, 0.2],
          [0.9, 0.27, 0.3],
        ].map(([l, c, y]) => at(l, c, y));
      for (const [x, y, z] of [
        [0, 2, 1],
        [0, 3, 2],
        [1, 2, 4],
        [2, 5, 4],
        [2, 3, 6],
        [2, 6, 5],
      ])
        idx.push(q[x], q[y], q[z]);
    }
    const top = add(0, 0.2, 0, 0),
      rim = Array.from({ length: 7 }, (_, i) => add(Math.cos((i / 7) * 6.283) * 0.27, 0.12, Math.sin((i / 7) * 6.283) * 0.27, 0));
    rim.forEach((v, i) => idx.push(top, rim[(i + 1) % 7], v));
    // the stem: x across, y from the flower (0) down to the ground (1)
    const [s0, s1, s2, s3] = [add(-1, 0, 0, 2), add(1, 0, 0, 2), add(-1, 1, 0, 2), add(1, 1, 0, 2)];
    idx.push(s0, s2, s1, s1, s2, s3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('part', new THREE.Float32BufferAttribute(along, 1));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        along.flatMap(() => [0, 1, 0]),
        3,
      ),
    );
    g.setIndex(idx);
    g.setAttribute(
      'seat',
      this.seats(n, rnd, () => (rnd() < 0.16 ? 0.7 + rnd() * 2.8 : -0.7 - rnd() ** 1.3 * 13)),
    );
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.7 }),
      mesh = new THREE.InstancedMesh(g, m, n),
      q: N = attribute('position', 'vec3'),
      seat: N = attribute('seat', 'vec4'),
      { u, x, y, z, cover } = this.place(land, seat),
      real: N = u.add(this.clime.origin),
      w = this.clime.mask(real),
      { growth } = this.clime.plan,
      patch: N = smoothstep(
        0.42,
        0.62,
        mx_noise_float(vec3(real.mul(0.3), z.mul(0.4), 9))
          .mul(0.5)
          .add(0.5),
      ),
      grown: N = growth.open(w, patch, seat.w).mul(cover).clamp(0, 1.1),
      size: N = seat.z
        .mul(0.026)
        .add(0.036)
        .mul(grown)
        .mul(smoothstep(4, 12, z.negate()).mul(0.5).add(1)),
      high: N = seat.w
        .mul(0.24)
        .add(0.24)
        .mul(z.greaterThan(0).select(float(0.55), float(1)))
        .add(growth.high(w)),
      lean: N = this.lean(b, x, z, float(0.8));
    // they look a little towards the light and towards whoever looks at them
    const part: N = attribute('part', 'float'),
      stem: N = part.greaterThan(1.5),
      // each is turned its own way
      a: N = seat.x.mul(613).fract().mul(6.283),
      own: N = vec3(q.x.mul(a.cos()).sub(q.z.mul(a.sin())), q.y, q.x.mul(a.sin()).add(q.z.mul(a.cos()))),
      left: N = q.y.oneMinus(), // how much of the height a point of the stem has
      head: N = vec3(x.add(lean.x), y.add(high.mul(grown)), z.add(lean.y)).add(
        vec3(own.x, own.y.mul(0.7).sub(own.z.mul(0.72)), own.z.mul(0.7).add(own.y.mul(0.72))).mul(size),
      ),
      stalk: N = vec3(
        x.add(lean.x.mul(left.mul(left))).add(q.x.mul(0.0055).mul(grown)),
        y.add(high.mul(grown).mul(left)),
        z.add(lean.y.mul(left.mul(left))),
      );
    m.positionNode = stem.select(stalk, head);
    const kind: N = seat.w.mul(7.31).fract(),
      petal: N = growth.petal(w, kind),
      heart: N = growth.heart(w, kind);
    // a petal is deep at its root and in its fold, light along the lifted edge
    const face: N = varying(
      stem.select(
        mix(growth.root(w), growth.tip(w, seat.z), 0.35),
        part.lessThan(0.01).select(heart, petal.mul(smoothstep(0.05, 0.95, part).mul(0.62).add(0.44)).mul(q.y.mul(1.1).add(0.8))),
      ) as N,
    ) as N;
    m.colorNode = face;
    if (growth.shine) m.emissiveNode = face.mul(growth.shine(w)).mul(stem.select(float(0.12), float(1)));
    m.normalNode = toView(vec3(0, 0.9, 0.5).normalize());
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.many.push({ mesh, all: n });
    return mesh;
  }
}
