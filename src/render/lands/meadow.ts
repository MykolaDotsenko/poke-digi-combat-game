import * as THREE from 'three/webgpu';
import {
  attribute,
  exp,
  float,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HALF, toView, type Land, type N } from './kit';
import { turfOf } from '../strokes';
import { gale, ripple } from '../quake';
import { maze } from '../crust';
import { cushions, drops, flowers, hollow, ledges, pool, skyIn, type Bloom, type Seat } from '../growth';
import { sheaves } from '../sheaves';
import { birds, perches } from '../flock';

/** How much of the old circle lies under rain water. */
const POOLS = 0.34;
/** Lightning rods of the meadow: foot x, height, foot z. */
const RODS: [number, number, number][] = [
  [-5.4, 4.6, -3.6],
  [5.4, 4.6, -3.6],
];

const grow: Land['grow'] = async (k) => {
  const { g, t, storm, rock, parts } = k,
    k0 = k,
    [ringC, ringR] = k.ring,
    back = await k.paint('meadow');
  /** Gusts roll over the grass as bands of light. */
  const gust = (p: N): N =>
    mx_noise_float(vec3(p.x.mul(0.32).sub(t.mul(0.75)), p.z.mul(0.5), t.mul(0.12)))
      .mul(0.5)
      .add(0.5);
  {
    const bm = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false }),
      u: N = uv(),
      field: N = smoothstep(0.375, 0.33, u.y),
      w: N = mx_noise_float(vec3(u.x.mul(46).sub(t.mul(0.5)), u.y.mul(150), t.mul(0.1)));
    const s: N = texture(back, u.add(vec2(t.mul(0.00004), 0)).add(vec2(w.mul(field).mul(0.0007), w.mul(field).mul(0.0009)))).rgb;
    let c: N = s.pow(vec3(2.2, 2.2, 2.2)).mul(2.9);
    c = c.mul(w.mul(field).mul(0.22).add(1));
    // lightning lights the thunderhead from inside
    const cell: N = exp(length(vec2(u.x.sub(0.66).mul(4), u.y.sub(0.62).mul(5))).mul(-1.5));
    c = c.add(vec3(0.75, 0.8, 1).mul(storm).mul(cell).mul(s.b.mul(1.5).add(0.2)).mul(1.5));
    bm.colorNode = c;
    k.horizon(bm, g);
  }
  // ---- the old circle, half swallowed by the meadow ----
  const fm = new THREE.MeshStandardNodeMaterial();
  {
    const p: N = positionWorld,
      at: N = vec2(p.x.div(HALF * 2).add(0.5), p.z.div(HALF * -2).add(0.5)),
      c: N = texture(ringC, at).rgb,
      r: N = texture(ringR, at),
      k: N = texture(rock, p.xz.mul(1.35)),
      k2: N = texture(rock, p.xz.mul(0.42).add(0.3));
    const s: N = r.xy.sub(0.5).mul(1.8).add(k.xy.sub(0.5).mul(0.9)).add(k2.xy.sub(0.5).mul(0.4)),
      n: N = mx_fractal_noise_float(vec3(p.x.mul(0.7), p.z.mul(0.7), 3), 4)
        .mul(0.5)
        .add(0.5),
      far: N = length(p.xz);
    const hot: N = smoothstep(0.18, 0.6, c.r.sub(c.b.mul(2.2)).sub(c.g.mul(0.7))),
      grey: N = c.dot(vec3(0.3, 0.5, 0.2)),
      deep: N = hollow(p),
      wet: N = pool(deep, POOLS),
      // the stone round a puddle is dark with water
      damp: N = pool(deep, POOLS + 0.13);
    const soil: N = smoothstep(0.64, 0.78, n.add(smoothstep(5, 9, far).mul(0.38))).mul(hot.oneMinus()),
      curl = maze(p.xz, 1.15),
      moss: N = smoothstep(0.58, 0.72, n.add(k.z.mul(0.2)).add(curl.ridge.sub(0.5).mul(0.34))).mul(0.86);
    const ring: N = drops(p, t)
      .mul(0.22)
      .add(gale(k0.blows, p, 1.3).mul(0.1));
    fm.normalNode = toView(vec3(mix(s.x, ring.x, wet).negate(), 1, mix(s.y, ring.y, wet).negate()).normalize());
    const stone: N = mix(
        vec3(0.84, 0.8, 0.76).mul(grey.mul(3.6).add(0.2)),
        vec3(0.17, 0.21, 0.06).mul(curl.ridge.mul(0.45).add(0.75)).mul(curl.lit.mul(0.45).add(1)),
        moss,
      ),
      earth: N = mix(vec3(0.13, 0.085, 0.045), vec3(0.26, 0.22, 0.07), k2.z);
    fm.colorNode = mix(stone.mul(k.z.mul(0.7).add(0.62)), earth.mul(k.z.mul(0.8).add(0.5)), soil)
      .mul(damp.mul(-0.42).add(1))
      .mul(wet.mul(-0.45).add(1));
    fm.roughnessNode = mix(mix(mix(r.z.mul(0.5).add(0.38), float(0.95), soil.max(moss)), float(0.34), damp.mul(0.7)), float(0.05), wet);
    const pulse: N = sin(length(p.xz).mul(2.4).sub(t.mul(2.2)))
      .mul(0.5)
      .add(0.5);
    fm.emissiveNode = vec3(0.05, 1, 0.74)
      .mul(hot)
      .mul(pulse.pow(3).mul(1.7).add(0.28))
      .add(vec3(0.3, 0.9, 1).mul(hot).mul(storm).mul(1.4))
      .add(skyIn(back, ring).mul(wet).mul(1.9));
    fm.envMapIntensity = 0.8;
  }
  const deck = new THREE.Mesh(new THREE.CircleGeometry(9.32, 96).rotateX(-Math.PI / 2), fm);
  deck.receiveShadow = true;
  g.add(deck);
  // ---- the slope around it ----
  const height = (x: number, z: number) => {
    const r = Math.hypot(x, z),
      k = Math.min(1, Math.max(0, (r - 8.6) / 8));
    return -0.03 - k * k * 1.7 + Math.sin(x * 0.41 + 1) * Math.cos(z * 0.37) * 0.34 * k;
  };
  const slope = new THREE.RingGeometry(8.6, 34, 96, 14).rotateX(-Math.PI / 2),
    sp = slope.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setY(i, height(sp.getX(i), sp.getZ(i)));
  slope.computeVertexNormals();
  const gm = new THREE.MeshStandardNodeMaterial({ roughness: 1 }),
    gp: N = positionWorld;
  gm.colorNode = mix(vec3(0.1, 0.115, 0.03), vec3(0.42, 0.31, 0.085), gust(gp)).mul(turfOf(gp.xz));
  const land = new THREE.Mesh(slope, gm);
  land.receiveShadow = true;
  g.add(land);
  // ---- grass: every blade bends with the same gusts ----
  const blade = new THREE.BufferGeometry();
  blade.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-0.5, 0, 0, 0.5, 0, 0, -0.38, 0.45, 0.05, 0.38, 0.45, 0.05, -0.2, 0.8, 0.16, 0.2, 0.8, 0.16, 0, 1, 0.3],
      3,
    ),
  );
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(7).fill([0, 0.8, 0.6]).flat(), 3));
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    spots: [number, number, number, number][] = [];
  const put = (x: number, z: number, h: number, y = height(x, z)) => spots.push([x, y, z, h]);
  for (let i = 0; i < 11500; i++) {
    const a = Math.PI * (1.02 + rnd() * 0.96),
      r = 7.4 + rnd() ** 1.5 * 13;
    put(Math.cos(a) * r * 1.12, Math.sin(a) * r, 0.34 + rnd() * 0.5 + (r > 9 ? 0.2 : -0.12));
  }
  for (let i = 0; i < 260; i++) {
    const a = rnd() * 6.283,
      r = 2.6 + rnd() * 5.2,
      x = Math.cos(a) * r * 1.2,
      z = Math.sin(a) * r;
    if (z > -1.7 && z < 1.4) continue;
    for (let k = 0; k < 9; k++) put(x + (rnd() - 0.5) * 0.34, z + (rnd() - 0.5) * 0.34, 0.12 + rnd() * 0.24, 0);
  }
  // tufts between the camera and the ring; they stay below the feet of the fighters
  for (let i = 0; i < 46; i++) {
    const x = (rnd() - 0.5) * 23,
      z = 3.5 + rnd() * 2;
    for (let k = 0; k < 14; k++) put(x + (rnd() - 0.5) * 0.7, z + (rnd() - 0.5) * 0.3, 0.16 + rnd() * 0.34, 0);
  }
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const grass = new THREE.InstancedMesh(blade, undefined, spots.length),
    o = new THREE.Object3D(),
    mm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.8 });
  grass.material = mm;
  spots.forEach(([x, y, z, h], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, rnd() * 6.283, 0);
    o.scale.set(0.022 + rnd() * 0.022 + (z < -11 ? 0.02 : 0), h, h);
    o.updateMatrix();
    grass.setMatrixAt(i, o.matrix);
  });
  {
    // positions leave the instance matrix first, so the wind pushes them in world space
    const up: N = attribute('position', 'vec3').y,
      p: N = positionLocal,
      wind: N = gust(p),
      flick: N = sin(t.mul(5).add(p.x.mul(7)).add(p.z.mul(5))).mul(0.05);
    const push: N = wind.mul(0.62).add(flick).mul(up.mul(up)).mul(0.55);
    // a heavy blow lays the grass down in a ring, and the feet of the fighters part it
    const bow: N = gale(k.blows, p);
    let lean: N = vec2(push, push.mul(0.12)).add(bow.mul(up).mul(0.85));
    for (const [x, y] of [
      [k.feet.x, k.feet.y],
      [k.feet.z, k.feet.w],
    ]) {
      const away: N = p.xz.sub(vec2(x, 0)),
        d: N = length(away).max(0.05);
      lean = lean.add(
        away
          .div(d)
          .mul(smoothstep(2.3, 0.4, d))
          .mul(smoothstep(1.2, 0, y))
          .mul(up)
          .mul(0.34),
      );
    }
    mm.positionNode = p.add(vec3(lean.x, push.mul(-0.28).sub(length(bow).mul(up).mul(0.3)), lean.y));
    const dry: N = mx_noise_float(vec3(positionWorld.x.mul(0.5), positionWorld.z.mul(0.5), 4))
      .mul(0.5)
      .add(0.5);
    mm.colorNode = mix(
      mix(vec3(0.035, 0.06, 0.015), vec3(0.07, 0.05, 0.015), dry),
      mix(vec3(0.38, 0.42, 0.1), vec3(0.86, 0.6, 0.19), dry),
      up.mul(up.mul(0.4).add(0.6)),
    ).mul(
      wind
        .mul(0.6)
        .add(0.7)
        .add(ripple(k.blows, positionWorld, 1.7, 1.1).mul(0.7)),
    );
    mm.normalNode = toView(vec3(0, 1, 0.35).normalize());
    mm.envMapIntensity = 0.6;
  }
  // near and far blades are shuffled, so a shorter list only thins the field
  k.lush.push((n) => {
    grass.count = Math.round(spots.length * n);
  });
  grass.frustumCulled = false;
  grass.receiveShadow = true;
  g.add(grass);
  // ---- standing stones ----
  const wall = k.masonry('#a39f90', 0.5, true, 0, vec3(0.1, 0.14, 0.035), { lichen: vec3(0.56, 0.43, 0.09) }),
    set = (n: string, x: number, y: number, z: number, turn = 0, s = 1) => {
      const q = new THREE.Mesh(parts.get(n)!.geometry, wall);
      q.position.set(x, y, z);
      q.rotation.y = turn;
      q.scale.setScalar(s);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    };
  const seats = [
    set('pillarB', -7.9, -0.2, -5.2, 0.4, 1.05),
    set('pillarC', 7.7, -0.2, -5.6, 1.4, 1.1),
    set('pillarC', -4.1, -0.25, -9.2, 2, 0.95),
    set('pillarB', 3.9, -0.3, -9.6, 0.9, 0.9),
  ];
  const down = set('pillarC', -1.1, 0.3, -9.9, 0, 0.8);
  down.rotation.set(0, -0.4, Math.PI / 2 - 0.04);
  // ---- what lives here: moss on every stone and in the joints, flowers in the grass, the last sheaves on the field ----
  const stones: THREE.Mesh[] = [],
    floor = (x: number, z: number, size: number): Seat => ({ at: new THREE.Vector3(x, 0, z), up: new THREE.Vector3(0, 1, 0), size });
  const tufts: Seat[] = ledges([...seats, down], rnd, 26, [0.07, 0.26]);
  for (let i = 0; i < 34; i++) {
    const a = rnd() * 6.283,
      r = 5.4 + rnd() * 3.4,
      x = Math.cos(a) * r * 1.15,
      z = Math.sin(a) * r;
    if (z > -2.2 && z < 2.2) continue;
    // cushions grow in families
    for (let j = 0; j < 5; j++) tufts.push(floor(x + (rnd() - 0.5) * 0.7, z + (rnd() - 0.5) * 0.4, 0.05 + rnd() ** 2 * 0.17));
  }
  const patch = (kind: Bloom, n: number, each: number, spread: number, front = false) => {
    const all: Seat[] = [];
    for (let i = 0; i < n; i++) {
      const cx = (rnd() - 0.5) * (front ? 21 : 24),
        cz = front ? 3.7 + rnd() * 1.5 : -3.4 - rnd() ** 1.2 * 8;
      for (let j = 0; j < each; j++) {
        const x = cx + (rnd() + rnd() - 1) * spread,
          z = cz + (rnd() + rnd() - 1) * spread * 0.6;
        all.push({
          ...floor(x, z, (front ? 0.24 : 0.4) + rnd() * 0.24),
          at: new THREE.Vector3(x, Math.hypot(x, z) > 8.6 ? height(x, z) : 0, z),
        });
      }
    }
    return all;
  };
  flowers(k, 'poppy', [...patch('poppy', 13, 9, 1.3), ...patch('poppy', 6, 5, 0.6, true)]);
  flowers(k, 'cornflower', [...patch('cornflower', 11, 9, 1.1), ...patch('cornflower', 5, 6, 0.5, true)]);
  flowers(k, 'daisy', [...patch('daisy', 10, 10, 1.2), ...patch('daisy', 7, 6, 0.5, true)]);
  sheaves(k, height, rnd);
  birds(k, [...perches(seats, rnd, 3), ...perches([down], rnd, 4)], { back: '#2b3140', belly: '#d8b070', glow: '#1fbfa0' }, rnd);
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * (1.05 + rnd() * 0.9),
      r = 7.7 + rnd() * 2.4,
      q = set(`rock${i % 3}`, Math.cos(a) * r, 0.02, Math.sin(a) * r, rnd() * 6, 0.25 + rnd() ** 2 * 1.1);
    q.rotation.x = rnd() * 3;
    stones.push(q);
  }
  cushions(k, [...tufts, ...ledges(stones, rnd, 5, [0.05, 0.16])], {
    deep: vec3(0.022, 0.05, 0.01),
    tip: vec3(0.3, 0.42, 0.06),
    rim: vec3(0.42, 0.5, 0.12),
  });
  // ---- lightning rods with a caught storm on top ----
  const iron = new THREE.MeshStandardNodeMaterial({ metalness: 1 });
  {
    const n: N = mx_fractal_noise_float(positionWorld.mul(6), 4).mul(0.5).add(0.5),
      rust: N = smoothstep(0.45, 0.68, n);
    iron.colorNode = mix(vec3(0.3, 0.31, 0.34), vec3(0.3, 0.11, 0.035), rust);
    iron.roughnessNode = mix(0.34, 0.85, rust);
    iron.metalnessNode = rust.oneMinus().mul(0.9);
  }
  const glass = new THREE.MeshStandardNodeMaterial({ roughness: 0.15 });
  glass.colorNode = vec3(0.05, 0.3, 0.26);
  glass.emissiveNode = vec3(0.08, 1, 0.78)
    .mul(
      sin(t.mul(13))
        .mul(sin(t.mul(7.3)))
        .mul(0.3)
        .add(1),
    )
    .mul(storm.mul(2.5).add(1.5));
  for (const [x, h, z] of RODS) {
    const q = new THREE.Group(),
      bars: THREE.BufferGeometry[] = [];
    q.position.set(x, -0.05, z);
    const bar = (a: number[], b: number[], r: number) => {
      const A = new THREE.Vector3(...a),
        B = new THREE.Vector3(...b),
        m = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 5, 1, true),
        mid = A.clone().add(B).multiplyScalar(0.5);
      bars.push(
        m
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()))
          .translate(mid.x, mid.y, mid.z),
      );
    };
    const N1 = 6,
      half = (i: number) => 0.42 - 0.31 * (i / N1),
      y = (i: number) => (h - 0.5) * (1 - (1 - i / N1) ** 1.25),
      c = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
    for (let i = 0; i < N1; i++)
      for (let k = 0; k < 4; k++) {
        const [a, b] = c[k],
          [d, e] = c[(k + 1) % 4],
          u = half(i),
          v = half(i + 1);
        bar([a * u, y(i), b * u], [a * v, y(i + 1), b * v], 0.028);
        bar([a * u, y(i), b * u], [d * v, y(i + 1), e * v], 0.014);
        bar([a * v, y(i + 1), b * v], [d * v, y(i + 1), e * v], 0.014);
      }
    bar([0, h - 0.6, 0], [0, h + 1, 0], 0.022);
    const frame = new THREE.Mesh(mergeGeometries(bars), iron);
    frame.castShadow = true;
    q.add(frame);
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.17 - i * 0.035, 20, 10).scale(1, 0.42, 1), glass);
      d.position.y = h - 0.28 + i * 0.2;
      q.add(d);
    }
    const l = new THREE.PointLight('#4dffd0', 16, 10, 1.7);
    l.position.set(0, h - 0.4, 0.6);
    q.add(l);
    l.userData.power = 13;
    k.lamps.push(l);
    g.add(q);
  }
  // ---- a thin curtain of rain in the evening light ----
  const drop = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.006, 0.55), undefined, 420),
    dm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  drop.material = dm;
  const at = new Float32Array(420 * 4);
  for (let i = 0; i < 420; i++) {
    at.set([(rnd() - 0.5) * 24, rnd() * 9, -9 + rnd() * 12.5, 0.8 + rnd() * 0.5], i * 4);
    drop.setMatrixAt(i, o.matrix.identity());
  }
  drop.geometry.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
  {
    const a: N = attribute('at', 'vec4'),
      q: N = attribute('position', 'vec3'),
      y: N = a.y.sub(t.mul(a.w).mul(11)).mod(9);
    dm.positionNode = vec3(a.x.add(q.x).add(y.add(q.y).mul(0.09)), y.add(q.y), a.z);
    dm.colorNode = vec3(0.85, 0.8, 0.72);
    dm.opacityNode = smoothstep(0, 0.5, uv().y).mul(0.2);
  }
  drop.frustumCulled = false;
  g.add(drop);
  return back;
};

/** The storm meadows, where masts of the forgotten network still burn. */
export const meadow: Land = {
  air: {
    sun: ['#ffd9a0', 4.6],
    sky: ['#a9b8dc', 0.5],
    ground: '#4a4420',
    rift: ['#9fc0ff', 2.8],
    kick: ['#ffc66a', 3.6],
    fog: '#7c7466',
    shine: 3.4,
    wet: 0.16,
    pools: POOLS,
    warm: '#ff5a28',
    glare: [7, 6, 0.85, '#ffdc9c'],
    mist: ['#d8b27c', 0.55],
    tone: { dark: '#e6ecff', light: '#fff5e0', punch: 1.07, rich: 1.06 },
    cast: { kind: 'clouds', power: 0.72, size: 15, tint: '#ffe0a0', shade: '#6a86c0', pace: 1.5 },
  },
  ground: { dust: '#a08a5c', crumbs: ['#6b5836', '#4c4a2a'] },
  wound: { dark: '#1a140a', glow: '#4dffd0', shine: 0.75, cool: 1.1, heal: 14 },
  lamp: (_, power, time, storm, jolt) => power + Math.sin(time * 13) * Math.sin(time * 7.3) * 4 + storm * 30 + jolt * 12,
  struck: (fx, x, power) => {
    fx.blades(x, Math.round(power * 15), 0.7 + power * 0.35);
    if (power < 0.75) return;
    // the wind of the blow reaches the edge of the field, and the masts let go of a spark
    for (const s of [-1, 1]) fx.blades(x + s * 3.4, Math.round(power * 7), 0.6, -2.4);
    const near = RODS[x < 0 ? 0 : 1];
    for (let i = 0; i < 2 + power * 2; i++) fx.spark(...near);
  },
  weather: (fx, at) => {
    if (Math.random() < 0.16) {
      const [x, y, z] = RODS[Math.random() < 0.5 ? 0 : 1];
      fx.spark(x, y, z);
    }
    fx.firefly(at);
  },
  grow,
};
