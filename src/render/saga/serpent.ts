import * as THREE from 'three/webgpu';
import {
  abs,
  attribute,
  float,
  fract,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  normalView,
  positionGeometry,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Joints } from '../avatar';
import { load } from '../unpack';
import type { Kit, N } from '../lands/kit';
import { dial } from './dials';
import { FURROW } from './sea';
import { shine } from './tree';

/**
 * Nenaid, who has eaten his own name: three heads, one hunger. He is one neck built by tools/build_serpent.py and shown three times,
 * each head with a will of its own. The dials say what he does; what is left of him in the end are two fangs.
 */
const RAD = Math.PI / 180,
  SEA = -0.62,
  JOINTS = 12;
interface Stance {
  x: number;
  y: number;
  z: number;
  /** degrees: how steeply the neck leaves the water, and which way it looks (0 = to the right, -90 = at us) */ lean: number;
  yaw: number;
  /** degrees of every joint of the neck */ curve: readonly number[];
  head: number;
  /** degrees the mouth is open */ jaw: number;
}
const bow = (back: number, over: number) =>
  Array.from({ length: JOINTS }, (_, i) => (i < 4 ? back * (1 - 0.15 * i) : -over * Math.sin(Math.PI * Math.min(1, (i - 3) / 7.5)) ** 0.8));
/** Where each of the three rises, how large it is, and how its own time runs. */
interface Head {
  x: number;
  z: number;
  size: number;
  yaw: number;
  pace: number;
  off: number;
}
const HEADS: readonly Head[] = [
  { x: -19, z: -27, size: 3.3, yaw: -34, pace: 1, off: 0 },
  { x: 6, z: -50, size: 5, yaw: -112, pace: 0.8, off: 2.1 },
  { x: 19.5, z: -25, size: 3, yaw: -148, pace: 1.13, off: 4.4 },
];
const loom = (h: Head): Stance => ({ x: h.x, y: 0, z: h.z, lean: 90, yaw: h.yaw, curve: bow(6, 17), head: -10, jaw: 9 });
const wrath = (h: Head, t: number): Stance => {
  const s = Math.max(0, Math.sin(t * 1.5 * h.pace + h.off * 1.7)) ** 3;
  return {
    ...loom(h),
    x: h.x * 0.66,
    y: -h.size * 2.35,
    lean: 94 - 12 * s,
    yaw: h.yaw + (h.x < 0 ? -18 : 14),
    curve: bow(9 - 7 * s, 19 - 4 * s),
    head: -4,
    jaw: 34 + 8 * s,
  };
};
/** The great head stretches up to the light. */
const feast = (h: Head, k: number): Stance => ({
  ...loom(h),
  yaw: -158,
  curve: bow(3, 11.5),
  head: 8,
  jaw: 56 * smooth(0, 0.35, k) * (1 - smooth(0.78, 0.9, k)),
});
/** In harness: low over the water, all three strain to the right. */
const pull = (h: Head, i: number, t: number): Stance => {
  const at = dial.furrow.value * 104 - 52,
    s = Math.sin(t * 2.6 + i * 1.3);
  return {
    x: at + [11, 14, 10][i] + 0.5 * s,
    y: -0.6,
    z: -FURROW + [-7.5, -3.4, 0.6][i],
    lean: 50 + 4 * s,
    yaw: [6, 0, -7][i],
    curve: bow(1, 9.2 + 0.8 * s),
    head: 6,
    jaw: 20 + 10 * Math.max(0, s),
  };
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const blend = (a: Stance, b: Stance, k: number): Stance => {
  const m = (p: number, q: number) => p + (q - p) * k;
  return {
    x: m(a.x, b.x),
    y: m(a.y, b.y),
    z: m(a.z, b.z),
    lean: m(a.lean, b.lean),
    yaw: m(a.yaw, b.yaw),
    curve: a.curve.map((v, i) => m(v, b.curve[i])),
    head: m(a.head, b.head),
    jaw: m(a.jaw, b.jaw),
  };
};

/** Wet dark scales drawn in three tones, a rim of cold light, and a fire far down the throat. */
function hide(k: Kit, mirror: boolean): THREE.Material {
  const { t, storm } = k,
    m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }),
    q: N = positionGeometry,
    p: N = positionWorld,
    // the file counts from the other end
    at: N = vec2(uv().x, uv().y.oneMinus()),
    kind: N = at.y.floor(),
    round: N = fract(at.y).div(0.9),
    is = (n: number): N => smoothstep(0.6, 0.4, abs(kind.sub(n))),
    n: N = normalWorld,
    own: N = attribute('color', 'vec3'),
    // scales in rows, each row half a scale further on
    row: N = q.x.mul(4.6),
    col: N = round.mul(11).add(fract(row.floor().mul(0.5))),
    cell: N = vec2(fract(row), fract(col).sub(0.5)),
    edge: N = smoothstep(0.62, 0.8, cell.x.add(cell.y.mul(cell.y).mul(1.5))),
    plate: N = smoothstep(0.62, 0.97, fract(q.x.mul(2.3))),
    belly: N = smoothstep(0.7, 0.76, round)
      .mul(smoothstep(7.4, 7.2, q.x))
      .mul(smoothstep(2.5, 3.5, kind))
      .mul(smoothstep(6.5, 5.5, kind)),
    lit: N = n
      .dot(vec3(-0.5, 0.62, 0.6))
      .mul(0.5)
      .add(0.5),
    tone: N = smoothstep(0.36, 0.5, lit)
      .mul(0.5)
      .add(smoothstep(0.7, 0.84, lit).mul(0.5)),
    rim: N = normalView.z.abs().oneMinus().pow(2.6),
    shade: N = mix(vec3(0.3, 0.36, 0.72), vec3(0.72, 0.42, 0.42), dial.day),
    light: N = mix(vec3(1.15, 1.35, 1.75), vec3(2.3, 1.5, 0.95), dial.day),
    drops: N = smoothstep(0.42, 0.7, mx_noise_float(q.mul(vec3(3, 9, 9)))),
    maw: N = dial.wrath.mul(0.7).add(dial.feast.mul(0.8)).add(dial.pull.mul(0.5)).clamp(0, 1).mul(0.9).add(0.12);
  let c: N = own.mul(mix(shade, light, tone));
  c = c.mul(edge.mul(is(4)).mul(0.72).oneMinus());
  c = mix(
    c,
    vec3(0.62, 0.56, 0.36)
      .mul(mix(shade, light, tone))
      .mul(plate.mul(0.62).oneMinus()),
    belly.mul(0.62),
  );
  c = c.add(own.mul(light).mul(drops).mul(tone).mul(is(4)).mul(0.9));
  // horn and tooth keep their own light, or the night would swallow them
  c = mix(c, own.mul(mix(vec3(0.62, 0.72, 1.05), vec3(1.5, 1.1, 0.8), dial.day)).mul(tone.mul(0.8).add(0.35)), is(7));
  c = c.add(
    mix(vec3(0.22, 0.62, 1.15), vec3(2.2, 1.05, 0.4), dial.day)
      .mul(rim)
      .mul(is(1).oneMinus())
      .mul(0.75),
  );
  c = c.add(vec3(0.7, 0.85, 1.4).mul(storm).mul(tone.mul(0.5).add(rim)).mul(0.8));
  c = c.add(
    vec3(3.4, 1.15, 0.2)
      .mul(at.x.pow(1.6))
      .mul(is(1))
      .mul(maw)
      .mul(
        sin(t.mul(7).add(q.x.mul(5)))
          .mul(0.12)
          .add(0.95),
      ),
  );
  // water runs down from him while he rises
  const up: N = p.y.sub(SEA),
    flow: N = mx_noise_float(vec3(p.x.mul(2.3), p.y.mul(0.34).add(t.mul(2.6)), p.z.mul(2.3))),
    poured: N = smoothstep(0.16, 0.46, flow)
      .mul(smoothstep(15, 0, up))
      .mul(sin(dial.snake.clamp(0, 1).mul(3.1416)).mul(0.9).add(0.22));
  c = mix(c, mix(vec3(0.42, 0.6, 0.86), vec3(1.5, 1.05, 0.75), dial.day), poured.mul(0.75));
  // the farther away, the more of the night lies between
  const far: N = smoothstep(-30, -62, p.z).mul(dial.day.mul(-0.24).add(0.42));
  c = mix(c, mix(vec3(0.03, 0.05, 0.11), vec3(0.62, 0.36, 0.26), dial.day), far.mul(is(1).mul(0.7).oneMinus()));
  if (mirror) c = c.mul(vec3(0.42, 0.5, 0.62));
  m.colorNode = c;
  // it does not go on below the glass, nor its picture above
  m.maskNode = mirror ? p.y.lessThan(SEA) : p.y.greaterThan(SEA - 0.1);
  return m;
}
/** Foam where a neck comes through the water. */
function foam(k: Kit) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }),
    q: N = uv().sub(0.5).mul(2),
    r: N = q.length(),
    lace: N = mx_fractal_noise_float(vec3(q.mul(5), k.t.mul(0.55)), 3),
    ring: N = smoothstep(1, 0.42, r.add(lace.mul(0.4)));
  m.colorNode = mix(vec3(0.34, 0.5, 0.78), vec3(1.5, 1.08, 0.8), dial.day);
  m.opacityNode = ring
    .mul(smoothstep(-0.12, 0.26, lace))
    .mul(dial.snake.mul(6).clamp(0, 1))
    .mul(0.85);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m);
  o.position.y = SEA + 0.03;
  o.renderOrder = -1;
  k.g.add(o);
  return o;
}

class Neck {
  readonly group = new THREE.Group();
  private joints: Joints;
  constructor(src: THREE.Object3D, coat: THREE.Material, eyes: THREE.Material, mirror: boolean) {
    const model = clone(src) as THREE.Group;
    this.joints = new Joints(model);
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh) return;
      const { name } = m.material as THREE.Material;
      m.frustumCulled = m.castShadow = m.receiveShadow = false;
      if (name === 'dark') m.material = new THREE.MeshBasicNodeMaterial({ color: 0x050208, fog: false });
      else m.material = name === 'iris' ? eyes : coat;
      if (mirror) m.renderOrder = -3;
    });
    this.group.add(model);
  }
  pose(s: Stance, h: Head, t: number) {
    const way = t * h.pace + h.off,
      bones: Record<string, readonly [number, number, number]> = {};
    s.curve.forEach(
      (z, i) => (bones[`n${i}`] = [z + 1.5 * Math.sin(way * 1.1 - i * 0.55), 3.1 * Math.sin(way * 0.8 - i * 0.5), 0.9 * Math.sin(way - i)]),
    );
    bones.head = [s.head + 3 * Math.sin(way * 1.2 - 6), 5 * Math.sin(way * 0.7 - 5), 4 * Math.sin(way * 0.9)];
    bones.jaw = [-s.jaw - 3 * Math.max(0, Math.sin(way * 1.4)), 0, 0];
    bones.barb1 = [10 * Math.sin(way * 1.7), 9 * Math.sin(way * 1.3), 0];
    bones.barb2 = [16 * Math.sin(way * 1.7 - 0.8), 12 * Math.sin(way * 1.3 - 0.8), 0];
    this.group.position.set(s.x, s.y, s.z);
    this.group.rotation.set(0, s.yaw * RAD, s.lean * RAD, 'YZX');
    this.group.scale.setScalar(h.size);
    this.joints.bend({ bones });
  }
  /** A point of the skeleton in the world. */
  where(bone: string, out: THREE.Vector3) {
    return this.joints.bones.get(bone)!.b.getWorldPosition(out);
  }
}

/** The plough: a share of white-hot iron, and three chains to those who pull it. */
function plough(k: Kit) {
  const g = new THREE.Group(),
    hot = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }),
    p: N = positionGeometry;
  const face: N = normalWorld
      .dot(vec3(-0.4, 0.6, 0.7))
      .mul(0.5)
      .add(0.5),
    iron: N = mix(vec3(0.05, 0.07, 0.16), vec3(0.42, 0.52, 0.86), smoothstep(0.45, 0.8, face)),
    sign: N = smoothstep(0.09, 0.03, abs(fract(p.x.add(p.y).mul(0.9)).sub(0.5))).mul(smoothstep(2.2, 2.4, p.y));
  hot.colorNode = mix(iron, vec3(3.4, 1.9, 0.6), smoothstep(1.9, -0.2, p.y.sub(p.x.mul(0.25)))).add(vec3(2.4, 1.3, 0.4).mul(sign)) as N;
  const share = new THREE.Shape([
    new THREE.Vector2(4.4, 0.2),
    new THREE.Vector2(-0.2, 3.1),
    new THREE.Vector2(-2.4, 3.5),
    new THREE.Vector2(-1.3, 1.2),
    new THREE.Vector2(-1.8, -1.6),
  ]);
  g.add(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(share, { depth: 0.5, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.3, bevelSegments: 2 }),
      hot,
    ),
  );
  for (const z of [-0.7, 1.2]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 5.4, 8).rotateZ(0.95).translate(-3.9, 4.6, z), hot);
    g.add(beam);
  }
  g.scale.setScalar(0.72);
  const glow = shine('#ffb45a', float(0.85), 19);
  glow.position.set(0, 0.6, 1);
  g.add(glow);
  k.g.add(g);
  const link = new THREE.MeshBasicNodeMaterial({ fog: false }),
    beads: N = smoothstep(
      0.32,
      0.5,
      abs(fract(uv().y.mul(26)).sub(0.5))
        .oneMinus()
        .sub(0.3),
    );
  link.colorNode = mix(vec3(0.35, 0.1, 0.02), vec3(2.6, 1.5, 0.5), beads) as N;
  const chains = HEADS.map(() => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 7, 1), link);
    o.frustumCulled = false;
    k.g.add(o);
    return o;
  });
  return { g, chains };
}

/** What he bit the sky with. They stand in the sea on both sides of the Oak, and people take them for the moon. */
export function fangs(k: Kit) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }),
    p: N = positionWorld,
    q: N = positionGeometry,
    u: N = uv(),
    lit: N = normalWorld
      .dot(vec3(-0.45, 0.5, 0.74))
      .mul(0.5)
      .add(0.5),
    tone: N = smoothstep(0.34, 0.52, lit)
      .mul(0.55)
      .add(smoothstep(0.74, 0.86, lit).mul(0.45)),
    ridge: N = smoothstep(0.42, 0.5, abs(fract(u.x.mul(13)).sub(0.5))).mul(0.16),
    crack: N = smoothstep(0.035, 0, abs(mx_fractal_noise_float(q.mul(vec3(0.42, 0.2, 0.42)), 3))),
    ivory: N = mix(
      mix(vec3(0.05, 0.075, 0.18), vec3(0.36, 0.43, 0.68), tone),
      mix(vec3(0.62, 0.32, 0.27), vec3(1.7, 1.28, 0.86), tone),
      dial.day,
    ),
    rim: N = normalView.z.abs().oneMinus().pow(3);
  let c: N = ivory.mul(ridge.oneMinus()).mul(crack.mul(0.45).oneMinus());
  c = c.add(
    mix(vec3(0.35, 0.6, 1.1), vec3(1.8, 1, 0.5), dial.day)
      .mul(rim)
      .mul(0.55),
  );
  // green with weed at the waterline; and wherever the sky cracks, they shine again
  c = mix(c, vec3(0.03, 0.09, 0.09), smoothstep(5, 0, p.y.abs().add(mx_noise_float(p.mul(0.8)).mul(2))).mul(0.8));
  c = c.add(vec3(0.3, 1.5, 1.35).mul(crack).mul(dial.crack).mul(1.6));
  m.colorNode = c;
  const line = Array.from({ length: 15 }, (_, i) => {
      const v = i / 14;
      return new THREE.Vector3(12.5 * Math.sin(v * 2.75) - 5 * v, 38 * v, 0);
    }),
    geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 60, 1, 22),
    at = geo.attributes.position,
    uvs = geo.attributes.uv,
    path = new THREE.CatmullRomCurve3(line),
    c0 = new THREE.Vector3(),
    v0 = new THREE.Vector3();
  // the tube becomes a tooth
  for (let i = 0; i < at.count; i++) {
    const v = uvs.getX(i);
    path.getPointAt(Math.min(1, v), c0);
    v0.fromBufferAttribute(at, i)
      .sub(c0)
      .multiplyScalar(3.1 * (1 - v) ** 0.66 + 0.02);
    at.setXYZ(i, c0.x + v0.x, c0.y + v0.y, c0.z + v0.z * 1.15);
    uvs.setXY(i, uvs.getY(i), v);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  for (const side of [-1, 1])
    for (const mirror of [false, true]) {
      const o = new THREE.Mesh(geo, m);
      o.scale.set(side * (side < 0 ? 1 : 0.9), (mirror ? -1 : 1) * (side < 0 ? 1 : 0.84), 1);
      o.position.set(side * (side < 0 ? 15 : 16), SEA, side < 0 ? -43 : -47);
      o.rotation.z = side * (mirror ? -1 : 1) * 0.05;
      if (mirror) o.renderOrder = -3;
      o.frustumCulled = false;
      g.add(o);
    }
  // light of their own, as of two moons
  for (const side of [-1, 1]) {
    const glow = shine('#9fc2ff', dial.fangs.mul(dial.day.oneMinus()).mul(0.24), 40);
    glow.position.set(side * 26, 17, -50);
    glow.renderOrder = -3;
    g.add(glow);
  }
  k.g.add(g);
  k.live.push(() => {
    const u0 = dial.fangs.value;
    g.visible = u0 > 0.01;
    g.position.y = 0;
    for (const o of g.children)
      if ((o as THREE.Mesh).geometry === geo) o.position.y = SEA + (o.scale.y < 0 ? 1 : -1) * 42 * (1 - smooth(0, 1, u0));
  });
}

/** Six eyes open under the water, two by two. */
export function eyes(k: Kit) {
  const g = new THREE.Group();
  [
    [-7.5, -5.5, 1],
    [0.5, -10, 1.5],
    [8.6, -4.6, 0.9],
  ].forEach(([x, z, size], n) => {
    for (const s of [-1, 1]) {
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
        raw: N = uv().sub(0.5).mul(2),
        wave: N = mx_noise_float(vec3(raw.mul(2.2), k.t.mul(0.8).add(n))).mul(0.09),
        q: N = raw.add(wave),
        open: N = smoothstep(n * 0.16, n * 0.16 + 0.5, dial.eyes)
          .mul(0.36)
          .add(0.001),
        lid: N = q.x.mul(q.x).oneMinus().max(0).mul(open),
        inside: N = smoothstep(0, 0.07, lid.sub(q.y.add(q.x.mul(s * 0.16)).abs())),
        slit: N = smoothstep(0.075, 0.13, q.x.abs().add(q.y.abs().mul(0.12))),
        halo: N = smoothstep(1, 0, raw.length()).pow(2).mul(dial.eyes).mul(0.3),
        rays: N = mx_noise_float(vec3(q.normalize().mul(5), n))
          .mul(0.5)
          .add(0.75);
      m.colorNode = mix(vec3(0.9, 0.16, 0.02), vec3(2.2, 1.5, 0.36), smoothstep(0.78, 0.12, q.length())).mul(rays) as N;
      m.opacityNode = inside.mul(slit).add(halo).clamp(0, 1).mul(dial.eyes.mul(5).clamp(0, 1));
      const o = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), m);
      o.scale.setScalar(size);
      o.position.set(x + s * 1.75 * size, SEA + 0.05, z);
      o.rotation.y = -s * 0.2;
      o.renderOrder = 1;
      g.add(o);
    }
  });
  k.g.add(g);
  k.live.push(() => void (g.visible = dial.eyes.value > 0.005));
}

/** Fetched only for the pictures he is in. */
export async function serpent(k: Kit) {
  const src = (await load('models/nenaid.glb.gz')).scene,
    lamp = new THREE.MeshBasicNodeMaterial({ fog: false }),
    fury: N = uniform(0),
    coats = [hide(k, false), hide(k, true)],
    g = new THREE.Group();
  lamp.colorNode = mix(vec3(2.6, 1.7, 0.5), vec3(4.2, 1, 0.2), fury) as N;
  const necks = HEADS.map((h) => {
      const own = [false, true].map((mirror) => {
          const n = new Neck(src, coats[+mirror], lamp, mirror),
            side = new THREE.Group();
          if (mirror) {
            side.scale.y = -1;
            side.position.y = SEA * 2;
          }
          side.add(n.group);
          g.add(side);
          return n;
        }),
        froth = foam(k);
      froth.scale.setScalar(h.size * 4.4);
      return { h, own, froth };
    }),
    { g: share, chains } = plough(k),
    disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), new THREE.MeshBasicNodeMaterial({ fog: false })),
    corona = shine('#ffc060', dial.day.mul(0.9).add(0.1), 30),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  (disc.material as THREE.MeshBasicNodeMaterial).colorNode = vec3(4, 2.7, 1.15) as N;
  const sun = new THREE.Group();
  sun.add(disc, corona);
  g.add(sun);
  k.g.add(g);
  k.live.push((time) => {
    const up = dial.snake.value,
      here = up > 0.005,
      eat = dial.feast.value,
      yoke = dial.pull.value;
    g.visible = here;
    share.visible = yoke > 0.01;
    for (const c of chains) c.visible = yoke > 0.01;
    for (const { froth } of necks) froth.visible = here;
    if (!here) return;
    fury.value = dial.wrath.value;
    necks.forEach(({ h, own, froth }, i) => {
      // they come up one after another
      const mine = smooth(i * 0.14, 0.72 + i * 0.14, up);
      let s = blend(loom(h), wrath(h, time), dial.wrath.value);
      const greed = smooth(0, 0.3, eat) * (1 - smooth(0.9, 1, eat));
      if (i === 1) s = blend(s, feast(h, eat), greed);
      else if (eat > 0) s = { ...s, x: s.x * 1.75 };
      s = blend(s, pull(h, i, time), yoke);
      const at = { ...s, y: s.y - h.size * 8.6 * (1 - mine) },
        size = { ...h, size: h.size + (2.3 - h.size) * yoke };
      for (const n of own) n.pose(at, size, time);
      froth.position.x = s.x;
      froth.position.z = s.z;
    });
    // the sun waits over the sea, and goes down the great throat
    const hold = smooth(0.42, 0.74, eat);
    sun.visible = eat > 0.001 && eat < 0.84;
    if (sun.visible) {
      necks[1].own[0].where('jaw', a);
      b.set(-15, 30, -57);
      sun.position.lerpVectors(b, a, hold);
      sun.scale.setScalar(1 - 0.72 * hold);
    }
    if (yoke > 0.01) {
      const x = dial.furrow.value * 104 - 52;
      share.position.set(x, SEA + 0.25 + 0.16 * Math.sin(time * 19), -FURROW - 0.2);
      share.rotation.z = -0.05 + 0.03 * Math.sin(time * 11);
      chains.forEach((c, i) => {
        a.set(x + 2.6, 2.1, -FURROW);
        necks[i].own[0].where('n7', b);
        c.position.lerpVectors(a, b, 0.5);
        c.scale.set(1, a.distanceTo(b), 1);
        c.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
      });
    }
  });
}
