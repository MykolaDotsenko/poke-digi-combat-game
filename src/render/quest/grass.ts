import * as THREE from 'three/webgpu';
import { abs, attribute, color, float, mix, mx_noise_float, sin, smoothstep, uniform, varying, vec2, vec3 } from 'three/tsl';
import { dice, toView } from '../lands/kit';
import { gale } from '../quake';
import { blend, gust, origin, weather } from './climate';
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
  constructor(b: Breath, land: Relief, blades = 11000) {
    this.group.add(this.blades(b, land, blades), this.flowers(b, land, 900));
  }
  /** Follows the camera; `wide` = how many metres one sees at the way. */
  follow(x: number, wide: number) {
    this.at.value = x;
    this.spread.value = Math.max(26, wide * 2.5);
  }
  lush(k: number) {
    for (const { mesh, all } of this.many) mesh.count = Math.round(all * k);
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
      cover: smoothstep(0.6, 0.95, z.greaterThan(0).select(g.y.min(g.z), g.y)) as N,
    };
  }
  private seats(n: number, rnd: () => number, z: () => number) {
    const at = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) at.set([rnd(), z(), rnd(), rnd()], i * 4);
    return new THREE.InstancedBufferAttribute(at, 4);
  }
  /** What bends everything that grows: gusts, blows and feet. */
  private lean({ t, blows, feet }: Breath, x: N, z: N, up: N): N {
    const wind: N = gust(t, x.add(origin), z),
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
    // most of it stands behind the way; in front of it there are only tufts, eight blades from one root
    const seats = this.seats(n, rnd, () => -0.45 - rnd() ** 1.45 * 21);
    for (let i = 0, x = 0, z = 0, k = 0; i < n; i += 6) {
      if (k++ % 8 === 0) [x, z] = [rnd(), 0.75 + rnd() * 4.2];
      seats.setXY(i, x + (rnd() - 0.5) * 0.007, z + (rnd() - 0.5) * 0.24);
    }
    g.setAttribute('seat', seats);
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.85 }),
      mesh = new THREE.InstancedMesh(g, m, n),
      q: N = attribute('position', 'vec3'),
      seat: N = attribute('seat', 'vec4'),
      up: N = q.y,
      { u, x, y, z, cover } = this.place(land, seat),
      real: N = u.add(origin),
      w = weather(real),
      clump: N = mx_noise_float(vec3(real.mul(0.55), z.mul(0.8), 2))
        .mul(0.5)
        .add(0.5),
      path: N = smoothstep(0.35, 1.5, abs(z)),
      front: N = z.greaterThan(0).select(float(0.62), float(1)),
      far: N = smoothstep(6, 18, z.negate()),
      long: N = blend(
        w,
        clump.mul(0.5).add(0.16),
        clump.mul(0.62).add(0.2),
        seat.z
          .mul(0.3)
          .add(0.72)
          .mul(smoothstep(0.7, 2.1, abs(z)).mul(0.75).add(0.25)),
        clump.mul(0.5).add(0.26),
      )
        .mul(seat.w.mul(0.6).add(0.6))
        .mul(path.mul(0.8).add(0.2))
        .mul(front)
        .mul(far.mul(0.5).add(1))
        .mul(cover),
      turn: N = seat.w.mul(6.283),
      ear: N = smoothstep(0.62, 0.8, up).mul(w.noon).mul(1.7).add(1),
      thick: N = seat.z.mul(0.02).add(0.02).add(far.mul(0.028)).mul(ear),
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
      root: N = blend(w, vec3(0.2, 0.2, 0.27), vec3(0.075, 0.06, 0.035), vec3(0.3, 0.17, 0.035), vec3(0.028, 0.075, 0.012)),
      tip: N = blend(
        w,
        mix(vec3(0.66, 0.76, 1), vec3(0.6, 0.5, 0.46), dry.mul(0.75)),
        mix(vec3(0.42, 0.37, 0.2), vec3(0.26, 0.3, 0.2), dry),
        mix(vec3(1, 0.66, 0.2), vec3(0.9, 0.72, 0.34), dry),
        mix(vec3(0.3, 0.54, 0.09), vec3(0.62, 0.68, 0.14), dry),
      );
    m.colorNode = varying(mix(root, tip, up.mul(up.mul(0.4).add(0.6))).mul(wind.mul(0.5).add(0.72)) as N) as N;
    m.normalNode = toView(vec3(0, 1, 0.35).normalize());
    m.envMapIntensity = 0.6;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.many.push({ mesh, all: n });
    return mesh;
  }
  /** Poppies, cornflowers and daisies: a few of them stay even in the heat, all of them come with the spring. */
  private flowers(b: Breath, land: Relief, n: number) {
    const rnd = dice(31),
      pos: number[] = [0, 0, 0],
      idx: number[] = [],
      P = 5;
    for (let i = 0; i < P * 2; i++) {
      const a = (i / (P * 2)) * Math.PI * 2,
        r = i % 2 ? 1 : 0.5;
      pos.push(Math.cos(a) * r, i % 2 ? 0.35 : 0.12, Math.sin(a) * r);
      idx.push(0, 1 + ((i + 1) % (P * 2)), 1 + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        Array(P * 2 + 1)
          .fill([0, 1, 0])
          .flat(),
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
      real: N = u.add(origin),
      w = weather(real),
      patch: N = smoothstep(
        0.42,
        0.62,
        mx_noise_float(vec3(real.mul(0.3), z.mul(0.4), 9))
          .mul(0.5)
          .add(0.5),
      ),
      grown: N = w.spring
        .mul(patch.mul(0.8).add(0.35))
        .add(w.noon.mul(smoothstep(0.8, 0.86, seat.w)).mul(0.75))
        .mul(cover)
        .clamp(0, 1.1),
      size: N = seat.z
        .mul(0.035)
        .add(0.05)
        .mul(grown)
        .mul(smoothstep(4, 12, z.negate()).mul(0.5).add(1)),
      high: N = seat.w
        .mul(0.24)
        .add(0.24)
        .mul(z.greaterThan(0).select(float(0.55), float(1)))
        .add(w.noon.mul(0.42)),
      lean: N = this.lean(b, x, z, float(0.8)),
      // they look a little towards the light and towards whoever looks at them
      tilt: N = vec3(q.x, q.y.mul(0.7).sub(q.z.mul(0.72)), q.z.mul(0.7).add(q.y.mul(0.72)));
    m.positionNode = vec3(x.add(lean.x), y.add(high.mul(grown)), z.add(lean.y)).add(tilt.mul(size));
    const kind: N = seat.w.mul(7.31).fract(),
      petal: N = mix(
        mix(vec3(0.92, 0.055, 0.03), vec3(0.13, 0.22, 0.95), smoothstep(0.55, 0.56, kind)),
        vec3(0.98, 0.95, 0.86),
        smoothstep(0.78, 0.79, kind),
      ),
      heart: N = mix(vec3(0.03, 0.015, 0.03), vec3(1, 0.66, 0.05), smoothstep(0.55, 0.56, kind)),
      r: N = vec2(q.x, q.z).length();
    m.colorNode = mix(heart, mix(petal, color('#d02014').mul(1.4) as N, w.noon), smoothstep(0.22, 0.34, r));
    m.normalNode = toView(vec3(0, 0.9, 0.5).normalize());
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.many.push({ mesh, all: n });
    return mesh;
  }
}
