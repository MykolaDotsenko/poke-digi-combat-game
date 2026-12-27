import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  cameraPosition,
  float,
  instanceIndex,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { blend, type Climate } from './climate';
import { glow } from './works';

/** What there is only above the clouds: the clouds themselves, birds by the hundred, wind one can see, and a cloak with a night in it. */

type N = any;
export type Dial = { value: number } & N;

/** A piece of cloud under his feet. `k` = how much of it is still there. */
export function billow(t: N) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 1 }),
    k: Dial = uniform(1),
    w: N = positionWorld,
    q: N = positionLocal,
    n: N = normalWorld,
    eye: N = (cameraPosition as N).sub(w).normalize(),
    face: N = n.dot(eye).clamp(0, 1),
    curl: N = mx_fractal_noise_float(q.mul(2.6).add(vec3(t.mul(0.12), 0, w.x.mul(0.3))), 3),
    rim: N = smoothstep(0.02, 0.5, face.add(curl.mul(0.4)));
  m.positionNode = q.add((n as N).mul(curl.mul(0.09)));
  m.colorNode = mix(vec3(0.55, 0.68, 0.95), vec3(1, 1, 1), smoothstep(-0.5, 0.7, n.y.add(curl.mul(0.5))));
  m.emissiveNode = mix(vec3(0.16, 0.22, 0.4), vec3(0.42, 0.36, 0.28), smoothstep(-0.2, 0.9, n.y)).mul(face.oneMinus().mul(0.5).add(0.6));
  // it does not fade all at once: holes come first
  m.opacityNode = rim
    .mul(smoothstep(k.oneMinus().sub(0.12), k.oneMinus().add(0.22), curl.mul(0.5).add(0.62)))
    .mul(smoothstep(0, 0.1, k))
    .clamp(0, 1);
  m.envMapIntensity = 0.7;
  return { m, k };
}

/** What the painted sea of clouds is close by: it lies under everything and ends before the camera. */
export function cloudland(t: N, clime: Climate) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
    w: N = positionWorld,
    x: N = w.x.add(clime.origin),
    k = clime.mask(x),
    at: N = vec3(x.mul(0.17).add(t.mul(0.02)), w.z.mul(0.3), t.mul(0.03)),
    heap: N = mx_fractal_noise_float(at, 4),
    // lit from one side: the slope decides
    slope: N = heap
      .sub(mx_fractal_noise_float(at.add(vec3(0.14, 0.2, 0)), 4))
      .mul(2.6)
      .add(0.5)
      .clamp(0, 1),
    shade: N = blend(
      k,
      vec3(0.34, 0.25, 0.32),
      vec3(0.46, 0.28, 0.1),
      vec3(0.012, 0.02, 0.07),
      mix(vec3(0.17, 0.08, 0.16), vec3(0.3, 0.46, 0.62), clime.turn),
    ),
    light: N = blend(
      k,
      vec3(1.02, 0.66, 0.42),
      vec3(1.05, 0.78, 0.38),
      vec3(0.09, 0.13, 0.32),
      mix(vec3(0.75, 0.4, 0.34), vec3(0.95, 1.05, 1.05), clime.turn),
    );
  m.colorNode = mix(shade, light, smoothstep(0.2, 0.85, slope).mul(0.8).add(heap.mul(0.25)).clamp(0, 1));
  m.opacityNode = smoothstep(-53, -45, w.z);
  m.fog = false;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(190, 62, 26, 14).rotateX(-Math.PI / 2).translate(0, 0, -23), m);
  o.position.y = -7.6;
  o.renderOrder = -1;
  return o;
}

/** Many small birds as one thing. Each beats its wings in its own time. */
export class Flight {
  readonly mesh: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  /** how fast they beat */ private readonly haste: Dial = uniform(1);
  constructor(
    bird: THREE.BufferGeometry,
    t: N,
    readonly n: number,
    glow = 0.25,
  ) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.75, side: THREE.DoubleSide }),
      q: N = positionLocal,
      id: N = float(instanceIndex),
      far: N = abs(q.z),
      beat: N = sin(t.mul(this.haste.mul(9).add(6)).add(id.mul(2.4))),
      tint: N = attribute('color', 'vec3');
    // a wing bends more towards its tip
    m.positionNode = q.add(
      vec3(0, far.mul(beat).mul(0.62).add(far.mul(far).mul(beat).mul(0.4)), far.mul(abs(beat)).mul(-0.12).mul(q.z.sign())),
    );
    m.colorNode = tint;
    m.emissiveNode = tint.mul(glow).add(
      vec3(1, 0.86, 0.5)
        .mul(smoothstep(0.35, 0.66, far))
        .mul(glow),
    );
    this.mesh = new THREE.InstancedMesh(bird, m, n);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
  }
  put(i: number, x: number, y: number, z: number, turn: number, size: number, tilt = 0) {
    this.o.position.set(x, y, z);
    this.o.rotation.set(0, turn, tilt);
    this.o.scale.setScalar(size);
    this.o.updateMatrix();
    this.mesh.setMatrixAt(i, this.o.matrix);
  }
  done(haste: number) {
    this.haste.value = haste;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** They go round and round behind everything: `mid` metres to the side, `high` up, `deep` behind, `wide` across. */
  wheel(time: number, mid: number, high: number, deep: number, wide: number, size: number) {
    for (let i = 0; i < this.n; i++) {
      const lag = ((i * 0.618) % 1) * 2.1,
        a = time * 0.34 + lag + (i % 2) * Math.PI,
        r = 0.75 + ((i * 0.377) % 1) * 0.35;
      this.put(
        i,
        mid + Math.cos(a) * wide * r,
        high + Math.sin(a * 2 + i) * 0.7 + ((i * 0.271) % 1) * 2.2,
        deep + Math.sin(a) * wide * 0.32 * r,
        -a - Math.PI / 2,
        size * (0.8 + ((i * 0.53) % 1) * 0.4),
        0.1 * Math.sin(a * 2),
      );
    }
    this.done(0.6);
  }
}

/** A shaft of light between the leaves: `w` wide, `h` high, leaning. */
export function shaft(t: N, w: number, h: number, tint: string, seed: number) {
  const m = glow(),
    u: N = uv(),
    x: N = abs(u.x.sub(0.5)).mul(2),
    slow: N = mx_noise_float(vec3(u.x.mul(5).add(seed), t.mul(0.16), seed))
      .mul(0.5)
      .add(0.6);
  m.colorNode = uniform(new THREE.Color(tint)) as N;
  m.opacityNode = smoothstep(1, 0.1, x)
    .mul(slow)
    .mul(smoothstep(0, 0.35, u.y))
    .mul(0.1);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
  o.rotation.z = -0.32;
  o.renderOrder = 3;
  return o;
}

/** Wind that has caught light: long threads run over a sheet `w` by `h` metres. `k` = how hard it blows, with its direction. */
export function gale(t: N, w: number, h: number, seed: number) {
  const m = glow(),
    k: Dial = uniform(0),
    way: Dial = uniform(1),
    u: N = uv(),
    x: N = u.x.mul(w),
    y: N = u.y.mul(h).add(sin(x.mul(0.5).add(t.mul(1.4)).add(seed)).mul(0.22)),
    run: N = t.mul(way).mul(13),
    thread = (f: number, thin: number): N => {
      const row: N = y.mul(f).add(seed);
      return smoothstep(0.42, 0.8, mx_noise_float(vec3(x.sub(run.mul(1 + f * 0.05)).mul(0.24), row.floor().mul(7.7), seed)).add(0.18)).mul(
        smoothstep(thin, 0, abs(row.fract().sub(0.5))),
      );
    };
  m.colorNode = vec3(0.86, 0.95, 1.1);
  m.opacityNode = thread(1.7, 0.09)
    .add(thread(3.1, 0.12).mul(0.6))
    .mul(k)
    .mul(smoothstep(0, 0.12, u.x))
    .mul(smoothstep(1, 0.88, u.x))
    .mul(smoothstep(0, 0.15, u.y))
    .mul(smoothstep(1, 0.8, u.y))
    .clamp(0, 1);
  m.fog = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
  mesh.renderOrder = 4;
  return { mesh, k, way };
}

/**
 * The night itself, seen through whatever has its shape: stars stand still behind it while it moves. `gone` = it falls apart, `warm` = the
 * stars wake up.
 */
export function nightly(t: N) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }),
    gone: Dial = uniform(0),
    warm: Dial = uniform(0),
    flash: Dial = uniform(0),
    w: N = positionWorld,
    n: N = normalWorld,
    eye: N = (cameraPosition as N).sub(w).normalize(),
    rim: N = n.dot(eye).abs().oneMinus(),
    // the sky behind goes along with whoever looks
    sky: N = w.xy.sub((cameraPosition as N).xy.mul(0.82)),
    stars = (f: number, s: number): N => {
      const g: N = sky.mul(f),
        cell: N = g.floor(),
        r: N = mx_noise_float(vec3(cell.x.mul(3.71), cell.y.mul(5.13), s)),
        at: N = vec2(mx_noise_float(vec3(cell.y.mul(2.3), cell.x.mul(1.9), s + 2)), r).mul(0.5),
        d: N = g.fract().sub(0.5).sub(at.mul(0.5)).length(),
        wink: N = sin(t.mul(2).add(r.mul(40)))
          .mul(0.3)
          .add(0.7);
      return smoothstep(0.13, 0.0, d)
        .mul(smoothstep(0.02, 0.3, r))
        .mul(wink);
    },
    river: N = mx_fractal_noise_float(vec3(sky.x.mul(0.45), sky.y.mul(0.8), 4), 3)
      .mul(0.5)
      .add(0.5),
    lit: N = stars(3.1, 1).add(stars(6.3, 7).mul(0.7)),
    torn: N = mx_noise_float((positionLocal as N).mul(7))
      .mul(0.5)
      .add(0.5);
  m.maskNode = torn.greaterThanEqual(gone.mul(1.12).sub(0.02));
  m.colorNode = mix(vec3(0.006, 0.009, 0.035), vec3(0.05, 0.05, 0.2), smoothstep(0.45, 0.9, river))
    .add(
      mix(vec3(0.55, 0.72, 1.3), vec3(1.5, 1.15, 0.65), warm)
        .mul(lit)
        .mul(warm.mul(1.4).add(0.9)),
    )
    .add(mix(vec3(0.16, 0.22, 0.62), vec3(0.9, 0.5, 0.2), warm).mul(rim.pow(3)))
    .add(vec3(0.8, 0.9, 1).mul(flash).mul(rim.mul(0.6).add(0.4)));
  m.fog = false;
  return { m, gone, warm, flash };
}

/** Birds come from every side of the sky and lie wing to wing, a raft `wide` metres long; `k` = how far they are with it. */
export function gather(birds: Flight, x: number, y: number, wide: number, k: number, time: number) {
  for (let i = 0; i < birds.n; i++) {
    const row = i % 4,
      col = Math.floor(i / 4) / Math.ceil(birds.n / 4),
      a = i * 2.399,
      fx = Math.cos(a) * (9 + (i % 5) * 1.4) + 4 * Math.sin(time * 0.7 + i),
      fy = 5 + ((i * 0.618) % 1) * 5,
      fz = -5 - ((i * 0.377) % 1) * 7,
      nx = (col + 0.05 * row - 0.52) * wide * 1.06,
      ny = -0.24 - 0.13 * (i % 3) + 0.05 * Math.sin(time * 5 + i * 1.3),
      nz = (row - 1.5) * 0.44;
    birds.put(
      i,
      x + fx + (nx - fx) * k,
      y + fy + (ny - fy) * k,
      fz + (nz - fz) * k,
      (1 - k) * (a + 1.5),
      1.05,
      0.1 * Math.sin(time * 2 + i),
    );
  }
  birds.done(1.2);
}
