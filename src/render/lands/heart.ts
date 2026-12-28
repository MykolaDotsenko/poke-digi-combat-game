import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  exp,
  float,
  fract,
  length,
  max,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_float,
  positionWorld,
  sin,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toView, dice, far, sheet, floorOf, lay, setter, lamp, type Kit, type Land, type N } from './kit';
import { gale, ripple } from '../quake';
import { hollow, ledges, pool as water, skyIn, type Seat } from '../growth';
import { amber, arches, columns, lanterns } from '../cave';

/** How much of the clay lies under the water that drips from the lake. */
const POOLS = 0.34;
const AMBER: N = vec3(1.25, 0.5, 0.09),
  LAKE: N = vec3(0.12, 0.5, 0.68);
/** Every blow is lightning in here: how brightly the place still burns from the last ones. */
const flashes = (k: Kit): N => {
  let sum: N = float(0);
  for (let i = 0; i < 4; i++) {
    const b: N = k.blows.element(i);
    sum = sum.add(b.z.mul(exp(b.y.mul(-3.4))));
  }
  return sum.clamp(0, 1.7);
};
/** Current in the floor: threads of ore, asleep until a blow runs through them. */
const ore = (p: N): N =>
  smoothstep(0.045, 0, mx_noise_float(vec3(p.x.mul(0.62), 3, p.z.mul(0.78))).abs()).mul(smoothstep(-0.3, 0.3, mx_noise_float(p.mul(0.3))));

/** Clay trodden by something heavy, wet in the hollows. */
function clayfloor(k: Kit, back: THREE.Texture, m: THREE.MeshStandardNodeMaterial, carve: N, relief: N, hot: N) {
  const p: N = positionWorld,
    lump: N = mx_fractal_noise_float(p.mul(vec3(0.9, 1, 0.9)), 4),
    dry: N = mx_worley_noise_float(vec3(p.x.mul(1.7).add(lump.mul(0.5)), 2, p.z.mul(2.1))),
    crack: N = smoothstep(0.62, 0.86, dry),
    pool: N = water(hollow(p), POOLS),
    ring: N = ripple(k.blows, p),
    vein: N = ore(p),
    foot = (x: N, y: N): N => smoothstep(1.7, 0.1, length(vec2(p.x.sub(x), p.z.mul(1.4)))).mul(smoothstep(1.4, 0, y)),
    shade: N = max(foot(k.feet.x, k.feet.y), foot(k.feet.z, k.feet.w)).mul(-0.3).add(1);
  m.colorNode = mix(vec3(0.15, 0.115, 0.145), vec3(0.4, 0.305, 0.32), lump.mul(0.5).add(0.5))
    .mul(carve)
    .mul(crack.mul(-0.45).add(1))
    .mul(pool.mul(-0.5).add(1))
    .mul(shade);
  const breath: N = sin(k.t.mul(0.8).add(p.x.mul(0.4)))
    .mul(0.25)
    .add(0.75);
  m.emissiveNode = AMBER.mul(
    vein
      .mul(ring.mul(2.2).add(breath.mul(0.1)))
      .add(hot.mul(ring.mul(1.6).add(breath.mul(0.62))))
      .add(ring.mul(crack).mul(0.4)),
  ).add(
    skyIn(back, vec2(ring.mul(0.06), mx_noise_float(vec3(p.x.mul(3), k.t.mul(0.3), p.z.mul(3))).mul(0.012)))
      .mul(pool)
      .mul(1.7),
  );
  m.roughnessNode = mix(float(0.8), float(0.42), pool);
  m.normalNode = toView(
    vec3(
      relief.x
        .mul(pool.oneMinus())
        .add(mx_noise_float(p.mul(3.1)).mul(0.2).mul(pool.oneMinus()))
        .add(ring.mul(0.1))
        .negate(),
      1,
      relief.y
        .mul(pool.oneMinus())
        .add(mx_noise_float(p.mul(3.1).add(7)).mul(0.2).mul(pool.oneMinus()))
        .negate(),
    ).normalize(),
  );
  m.envMapIntensity = 0.8;
  return m;
}

/** Wires that came through the ceiling and hang like roots. A few carry light down, and all of them swing from a blow. */
function roots(k: Kit, rnd: () => number) {
  const list: THREE.BufferGeometry[] = [];
  const hang = (x: number, z: number, end: number, w: number) => {
    const lot = rnd(),
      pts: THREE.Vector3[] = [],
      bend = (rnd() - 0.5) * 2.2;
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      pts.push(
        new THREE.Vector3(
          x + Math.sin(u * 3 + lot * 9) * 0.35 * u + bend * u * u,
          14 + (end - 14) * u,
          z + Math.cos(u * 2.4 + lot * 5) * 0.3 * u,
        ),
      );
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, w, 7),
      n = g.attributes.position.count,
      at = new Float32Array(n * 3),
      { uv: q } = g.attributes;
    for (let i = 0; i < n; i++) at.set([q.getX(i), lot, w], i * 3);
    // the end is worn thin
    for (let i = 0; i < n; i++) {
      const u = q.getX(i),
        c = pts[0].clone();
      new THREE.CatmullRomCurve3(pts).getPointAt(u, c);
      const s = u > 0.93 ? Math.max(0.12, (1 - u) / 0.07) : 1;
      g.attributes.position.setXYZ(
        i,
        c.x + (g.attributes.position.getX(i) - c.x) * s,
        c.y + (g.attributes.position.getY(i) - c.y) * s,
        c.z + (g.attributes.position.getZ(i) - c.z) * s,
      );
    }
    g.setAttribute('at', new THREE.BufferAttribute(at, 3));
    list.push(g);
  };
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1,
      z = -3.6 - rnd() * 13,
      x = side * (1.6 + rnd() * (7 - z * 0.6));
    hang(x, z, 3.7 + rnd() * 4.6 - (Math.abs(x) > 7 ? 1.8 : 0), 0.035 + rnd() ** 2 * 0.13);
  }
  const m = new THREE.MeshStandardNodeMaterial(),
    a: N = attribute('at', 'vec3'),
    p: N = attribute('position', 'vec3'),
    free: N = a.x.mul(a.x),
    push: N = gale(k.blows, p, 2.6),
    sway: N = sin(k.t.mul(0.7).add(a.y.mul(20))).mul(0.07);
  m.positionNode = p.add(vec3(push.x.mul(0.7).add(sway), push.x.abs().mul(0.1), push.y.mul(0.5)).mul(free));
  const wind: N = sin(a.x.mul(150).add(uv().y.mul(6.28)))
      .mul(0.5)
      .add(0.5),
    go: N = fract(k.t.mul(0.11).add(a.y.mul(7))).mul(1.5),
    live: N = smoothstep(0.55, 0.62, fract(a.y.mul(13))),
    spark: N = smoothstep(0.05, 0, a.x.sub(go).abs()).mul(live);
  m.colorNode = mix(vec3(0.1, 0.07, 0.09), vec3(0.42, 0.22, 0.14), wind);
  m.emissiveNode = AMBER.mul(
    spark
      .mul(1.5)
      .add(
        smoothstep(0.93, 1, a.x)
          .mul(live)
          .mul(
            sin(k.t.mul(2).add(a.y.mul(30)))
              .mul(0.3)
              .add(0.8),
          ),
      )
      .add(flashes(k).mul(wind).mul(0.16)),
  );
  m.roughness = 0.55;
  m.metalness = 0.35;
  const o = new THREE.Mesh(mergeGeometries(list), m);
  o.castShadow = true;
  o.frustumCulled = false;
  k.g.add(o);
}

const grow: Land['grow'] = async (k) => {
  const { g, t } = k,
    back = await k.paint('heart'),
    rnd = dice(61),
    flash = flashes(k);
  {
    const m = sheet(),
      u: N = uv();
    const raw: N = far(back, u),
      warm: N = smoothstep(0.02, 0.4, raw.r.sub(raw.b.mul(1.5))),
      // the braid beats slowly, like a heart that is not sure
      beat: N = sin(t.mul(1.15)).mul(0.5).add(0.5).pow(3),
      r: N = length(u.sub(vec2(0.523, 0.4)).mul(vec2(2.5, 1)));
    m.colorNode = raw
      .pow(vec3(1.2, 1.2, 1.16))
      .mul(2.35)
      .mul(warm.mul(beat.mul(0.32).sub(0.1)).add(1))
      .add(raw.mul(flash).mul(vec3(1.7, 1.1, 0.8)))
      .add(AMBER.mul(exp(r.mul(-9))).mul(flash.mul(0.28).add(beat.mul(0.05))));
    k.horizon(m, g);
  }
  {
    const { p, c, r, hot, grey } = floorOf(k),
      m = clayfloor(k, back, new THREE.MeshStandardNodeMaterial(), grey.mul(2.2).add(0.42).clamp(0, 1.3), r.xy.sub(0.5).mul(0.6), hot);
    m.colorNode = (m.colorNode as N).add(c.mul(smoothstep(9.3, 7, length(p.xz))).mul(0.12));
    lay(k, m);
  }
  {
    // the floor goes on as heaps of thrown-out clay
    const p: N = positionWorld,
      geo = new THREE.RingGeometry(9.2, 46, 120, 28).rotateX(-Math.PI / 2),
      at = geo.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i),
        z = at.getZ(i),
        q = Math.hypot(x, z),
        a = Math.atan2(z, x),
        out = Math.min(1, Math.max(0, (q - 9.3) / 5));
      at.setY(
        i,
        -0.05 +
          out * (0.4 * Math.sin(a * 9 + q * 0.5) * Math.sin(q * 0.7) + 0.34 * Math.sin(q * 0.5 + a * 4) + 0.14 * Math.sin(a * 37 + q)) -
          out * 0.1,
      );
    }
    geo.computeVertexNormals();
    const m = clayfloor(k, back, new THREE.MeshStandardNodeMaterial(), float(1), vec2(0, 0), float(0));
    m.transparent = true;
    m.opacityNode = smoothstep(42, 20, length(p.xz));
    const l = new THREE.Mesh(geo, m);
    l.receiveShadow = true;
    g.add(l);
  }
  roots(k, rnd);
  columns(k, rnd);
  arches(k, rnd);
  // The ring stood on pillars once; they have been gnawed through, and every stump shows teeth.
  const put = setter(k, k.masonry('#94808e', 0.55, true, 0.75, vec3(0.05, 0.05, 0.075), { lichen: vec3(0.42, 0.3, 0.2) }));
  const stumps = [
    put('pillarC', -6.4, -1.4, -6.6, 0.7, 1),
    put('pillarB', 6.9, -1.1, -7.4, 2.2, 0.95),
    put('pillarA', -10.6, -0.5, -9.2, 1, 1.05),
    put('pillarC', 11.4, -0.9, -9.6, 2.6, 1.05),
  ];
  for (let i = 0; i < 30; i++) {
    const a = Math.PI * (1.03 + rnd() * 0.94),
      r = 8.4 + rnd() * 3.4;
    put(`rock${i % 3}`, Math.cos(a) * r, -0.04, Math.sin(a) * r, rnd() * 6, 0.22 + rnd() ** 2 * 0.95);
  }
  const on = (x: number, z: number, size: number): Seat => ({ at: new THREE.Vector3(x, -0.02, z), up: new THREE.Vector3(0, 1, 0), size }),
    lit: Seat[] = ledges(stumps, rnd, 5, [0.14, 0.36], 0.4),
    lumps: Seat[] = [];
  // mushrooms stand in rings and families, most of them where the roots come out
  for (const [x, z, n, wide] of [
    [-4.6, -3.7, 8, 0.6],
    [4.9, -4, 9, 0.7],
    [8.2, -4.4, 7, 0.6],
    [-8, -4.6, 8, 0.7],
    [-1.4, -7.2, 6, 0.7],
    [-5.4, 3.5, 6, 0.4],
    [6, 3.6, 7, 0.45],
    [0.9, 3.9, 4, 0.3],
  ])
    for (let i = 0; i < n; i++)
      lit.push(
        on(
          x + (rnd() + rnd() - 1) * wide * 1.6,
          z + (rnd() + rnd() - 1) * wide * 0.7,
          z > 0 ? 0.1 + rnd() * 0.16 : 0.16 + rnd() ** 2 * 0.5,
        ),
      );
  for (const [x, z, s] of [
    [-3.4, -4.7, 0.3],
    [-3.05, -4.5, 0.16],
    [3.5, -5.2, 0.36],
    [9.3, -3.7, 0.4],
    [-9.3, -4.2, 0.42],
    [-8.8, -3.9, 0.2],
    [0.9, -9.6, 0.5],
    [-4.2, 3.6, 0.13],
    [7.3, 3.4, 0.16],
  ])
    lumps.push(on(x, z, s));
  lanterns(k, lit);
  amber(k, lumps);
  // Light of the floor and the wires is told by the lens: what stands far is only a dark shape.
  const dust = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  {
    const p: N = positionWorld,
      eye: N = length(p.sub(cameraPosition));
    dust.colorNode = LAKE.mul(
      mx_noise_float(vec3(p.x.mul(0.7).sub(p.y.mul(0.16)), p.y.mul(0.05), t.mul(0.12)))
        .mul(0.6)
        .add(0.5),
    );
    dust.opacityNode = smoothstep(0, 0.3, uv().x)
      .mul(smoothstep(1, 0.7, uv().x))
      .mul(smoothstep(0, 0.8, uv().y))
      .mul(smoothstep(2, 8, eye))
      .mul(0.085);
    for (const [x, z, w] of [
      [-5.6, -7.5, 2.6],
      [4.6, -9, 3.4],
      [9.4, -7, 1.9],
      [-11, -9, 2.4],
    ]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, 15), dust);
      o.position.set(x, 7, z);
      o.rotation.z = -0.13;
      o.renderOrder = 3;
      g.add(o);
    }
  }
  lamp(k, '#ffa53c', 26, -5.6, 1.1, -4.6);
  lamp(k, '#ff9a34', 26, 6.2, 1.2, -4.4);
  lamp(k, '#ffb45a', 24, 0.6, 3.6, -5.4, 16);
  return back;
};

/** The cave under the bottom of the lake, where all wires of Kodria hang like roots. */
export const heart: Land = {
  air: {
    sun: ['#ffe8cc', 4],
    sky: ['#7f82c4', 1.5],
    ground: '#a0683e',
    rift: ['#ffb052', 4.4],
    kick: ['#6fd0f6', 4.8],
    fog: '#2a2338',
    shine: 1.35,
    wet: 0.24,
    pools: POOLS,
    warm: '#ffb866',
    glare: [2.6, 6, 0.3, '#ffb45c'],
    mist: ['#7a5a70', 0.5],
    tone: { dark: '#e6e0ff', light: '#fff4e2', punch: 1.1, rich: 1.05 },
    cast: { kind: 'net', power: 0.42, size: 6.4, tint: '#ffb24a', below: true, floor: 0.4, pace: 0.6 },
  },
  // a little current is left: it flickers, and every blow wakes it up
  lamp: (i, power, time, _, jolt) =>
    power * (0.72 + 0.16 * Math.sin(time * 1.15 + i) + 0.1 * Math.sin(time * 17 + i * 5) * Math.sin(time * 2.3 + i) + jolt * 2.6),
  ground: { dust: '#8a7688', crumbs: ['#6a5866', '#3e3444'] },
  wound: { dark: '#0c0810', glow: '#ff9a30', shine: 2.2, cool: 2.4, heal: 11 },
  struck: (fx, x, power) => {
    fx.debris(x, Math.round(power * 5));
    fx.dust(x + (Math.random() - 0.5) * 5, Math.round(power * 6), 1.6);
    // a hard blow shakes sparks out of the wires under the ceiling
    if (power > 0.9) for (let i = 0; i < 3; i++) fx.gush(x + (Math.random() - 0.5) * 7, 3.4, -1.5, 2, 0.6, ['#ffc163', '#ff8a2a'], 0.6);
  },
  weather: (fx, at) => {
    fx.mote(at, false);
  },
  grow,
};
