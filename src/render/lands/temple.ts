import * as THREE from 'three/webgpu';
import {
  color,
  exp,
  float,
  floor,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { HALF, dice, toView, flame, type Land, type N } from './kit';
import { load } from '../unpack';
import { gale, ripple } from '../quake';
import { overgrown } from '../crust';
import { birds, perches } from '../flock';
import { lighter, weldable } from '../light';

/** Lamp positions. */
const FIRES: [number, number, number][] = [
  [-5.1, 1.75, -3.4],
  [5.1, 1.75, -3.4],
];
/** Tops of the pillars, from which mortar falls. */
const CORNICES: [number, number, number][] = [
  [-8, 4.6, -3.3],
  [8, 4.6, -3.3],
  [3.3, 3.2, -7.7],
  [-2.9, 2.8, -7.9],
];
const MOSS: N = vec3(0.085, 0.115, 0.045),
  OCHRE = { lichen: vec3(0.44, 0.27, 0.1) as N };
const grow: Land['grow'] = async (k) => {
  const { g, t, storm, rock, parts } = k,
    k0 = k,
    [ringC, ringR] = k.ring,
    back = await k.paint('backdrop'),
    seeds: number[][] = [],
    o = new THREE.Object3D();
  // thin cloud drifting past the edge of the ring
  for (const [z, y, s, k] of [
    [-26, -4.6, 1, 0.55],
    [-12.5, -2.7, 1.7, 0.42],
  ]) {
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(80, 7),
        new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }),
      ),
      u: N = uv();
    const n: N = mx_fractal_noise_float(vec3(u.x.mul(11).add(t.mul(0.035 * s)), u.y.mul(2.1), t.mul(0.04).add(s)), 4)
      .mul(0.5)
      .add(0.5);
    m.material.colorNode = mix(color('#3a2136'), color('#e08a5a'), smoothstep(0.35, 0.8, n).mul(u.y));
    m.material.opacityNode = smoothstep(0.36, 0.8, n)
      .mul(smoothstep(0, 0.45, u.y))
      .mul(smoothstep(1, 0.5, u.y))
      .mul(k);
    m.position.set(0, y, z);
    g.add(m);
  }
  const bronze = weldable(new THREE.MeshStandardNodeMaterial({ metalness: 1 }));
  {
    const n: N = mx_fractal_noise_float(positionWorld.mul(5), 4).mul(0.5).add(0.5),
      pat: N = smoothstep(0.5, 0.72, n);
    bronze.colorNode = mix(vec3(0.62, 0.33, 0.13), vec3(0.1, 0.25, 0.2), pat.mul(0.8)).mul(n.mul(0.6).add(0.6));
    bronze.roughnessNode = mix(0.24, 0.72, pat);
  }
  for (const [x, y, z] of FIRES) {
    const o = new THREE.Group();
    o.position.set(x, 0, z);
    const p = [
      [0.36, 0],
      [0.36, 0.05],
      [0.28, 0.1],
      [0.12, 0.16],
      [0.075, 0.3],
      [0.095, 0.42],
      [0.06, 0.5],
      [0.055, y - 0.62],
      [0.1, y - 0.52],
      [0.07, y - 0.44],
      [0.2, y - 0.36],
      [0.38, y - 0.2],
      [0.46, y - 0.04],
      [0.49, y],
      [0.44, y],
      [0.3, y - 0.14],
      [0, y - 0.16],
    ].map(([a, b]) => new THREE.Vector2(a, b));
    const q = new THREE.Mesh(new THREE.LatheGeometry(p, 40), bronze);
    q.castShadow = q.receiveShadow = true;
    o.add(q);
    for (let i = 0; i < 3; i++) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 20), bronze),
        a = i * 2.094 + 0.5;
      h.position.set(Math.cos(a) * 0.47, y - 0.16, Math.sin(a) * 0.47);
      h.rotation.y = -a;
      o.add(h);
    }
    const l = new THREE.PointLight('#ff8a3c', 26, 11, 1.7);
    l.position.set(0, y + 0.55, 0.3);
    o.add(l);
    l.userData.power = 24;
    k.lamps.push(l);
    g.add(o);
  }
  for (let i = 0; i < 60; i++) {
    const r = (k: number) => (((Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;
    seeds.push([r(1), r(2), r(3), r(4), r(5)]);
  }

  // ---- the far world ----
  const bm = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false });
  {
    const u: N = uv(),
      low: N = smoothstep(0.62, 0.2, u.y),
      flow: N = vec2(
        mx_noise_float(vec3(u.x.mul(26).add(t.mul(0.05)), u.y.mul(16), t.mul(0.05))),
        mx_noise_float(vec3(u.x.mul(26), u.y.mul(16).sub(t.mul(0.04)), t.mul(0.05).add(9))),
      );
    const s: N = texture(back, u.add(flow.mul(low.mul(0.0022).add(0.0002)))).rgb;
    let c: N = s.pow(vec3(2.2, 2.2, 2.2)).mul(2.05);
    const x: N = u.x.mul(2.5),
      off: N = mx_noise_float(vec3(u.y.mul(9), 2, t.mul(0.12)))
        .mul(0.05)
        .add(mx_noise_float(vec3(u.y.mul(38), 7, 0)).mul(0.016))
        .add(mx_noise_float(vec3(u.y.mul(130), 3, floor(t.mul(9)))).mul(0.0035));
    const d: N = x.sub(1.62).sub(off).abs(),
      span: N = smoothstep(0.42, 0.6, u.y).mul(smoothstep(0.97, 0.74, u.y)),
      lum: N = s.dot(vec3(0.3, 0.5, 0.2));
    c = c
      .add(
        vec3(0.3, 0.2, 1)
          .mul(exp(d.mul(-7)))
          .mul(span)
          .mul(lum.mul(1.6).add(0.12)),
      )
      .add(
        vec3(0.1, 0.85, 0.72)
          .mul(exp(d.mul(-42)))
          .mul(span)
          .mul(0.9),
      )
      .add(
        vec3(0.9, 1, 0.97)
          .mul(step(d, span.mul(0.0085)))
          .mul(3.4),
      );
    const near: N = exp(x.sub(1.75).abs().mul(-2.2));
    c = c.add(vec3(0.55, 0.6, 1).mul(storm).mul(near).mul(lum.mul(lum)).mul(3));
    bm.colorNode = c;
  }
  k.horizon(bm, g);

  // ---- the ring ----
  const fm = new THREE.MeshStandardNodeMaterial();
  {
    const p: N = positionWorld,
      at: N = vec2(p.x.div(HALF * 2).add(0.5), p.z.div(HALF * -2).add(0.5)),
      c: N = texture(ringC, at).rgb,
      r: N = texture(ringR, at),
      k: N = texture(rock, p.xz.mul(1.35)),
      k2: N = texture(rock, p.xz.mul(0.42).add(0.3));
    const dry: N = smoothstep(0.2, 0.6, r.z),
      s: N = r.xy.sub(0.5).mul(2.1).add(k.xy.sub(0.5).mul(dry).mul(0.85)).add(k2.xy.sub(0.5).mul(dry).mul(0.35));
    const wet: N = vec2(mx_noise_float(vec3(p.xz.mul(5), t.mul(0.5))), mx_noise_float(vec3(p.xz.mul(5), t.mul(0.5).add(7))))
      .add(gale(k0.blows, p, 1.3).mul(9))
      .mul(dry.oneMinus())
      .mul(0.012);
    fm.normalNode = toView(vec3(s.x.add(wet.x).negate(), 1, s.y.add(wet.y).negate()).normalize());
    const hot: N = smoothstep(0.18, 0.6, c.r.sub(c.b.mul(2.2)).sub(c.g.mul(0.7))),
      gold: N = smoothstep(0.08, 0.22, c.r.sub(c.b.mul(1.6)))
        .mul(smoothstep(0.62, 0.42, r.z))
        .mul(hot.oneMinus());
    // moss creeps in from the edge, and lichen sits where nobody treads
    const slow: N = mx_noise_float(vec3(p.x.mul(0.42), 5, p.z.mul(0.55)))
        .mul(0.5)
        .add(0.5),
      old: N = smoothstep(0.66, 1.02, slow.add(smoothstep(5.2, 9.2, length(p.xz)).mul(0.5)))
        .mul(hot.max(gold).oneMinus())
        .mul(dry),
      grown = overgrown(c.mul(k.z.mul(0.7).add(0.62)).mul(1.12), p, vec3(0, 1, 0), old, slow, MOSS, OCHRE);
    fm.colorNode = grown.paint;
    fm.roughnessNode = r.z.mul(k.z.mul(-0.16).add(1.06)).add(grown.rough).clamp(0.07, 1);
    fm.metalnessNode = gold.mul(0.9);
    fm.emissiveNode = vec3(1, 0.19, 0.022)
      .mul(hot)
      .mul(
        sin(t.mul(1.5).add(p.x.mul(1.7)).add(p.z))
          .mul(0.3)
          .add(1)
          .add(ripple(k0.blows, p, 1.4, 0.8).mul(1.3)),
      )
      .mul(2.6);
    fm.envMapIntensity = 0.85;
  }
  const deck = new THREE.Mesh(new THREE.CircleGeometry(9.32, 96).rotateX(-Math.PI / 2), fm);
  deck.receiveShadow = true;
  g.add(deck);

  // ---- masonry ----
  const wall = k.masonry('#8c7880', 0.5, true, 1, MOSS, OCHRE),
    cliff = k.masonry('#5c4c58', 0.16, true, 1, MOSS, OCHRE);
  const put = (n: string, x: number, y: number, z: number, turn = 0, s = 1, m = wall) => {
    const q = new THREE.Mesh(parts.get(n)!.geometry, m);
    q.position.set(x, y, z);
    q.rotation.y = turn;
    q.scale.setScalar(s);
    q.castShadow = q.receiveShadow = true;
    g.add(q);
    return q;
  };
  const crag = put('crag', 0, 0, 0, 0, 1, cliff),
    cp = crag.geometry.attributes.position;
  for (let i = 0; i < cp.count; i++)
    if (Math.hypot(cp.getX(i), cp.getZ(i)) < 9.2) cp.setY(i, Math.min(cp.getY(i), -0.35));
    else cp.setY(i, Math.min(cp.getY(i), 0.02));
  put('pillarA', -8.15, -0.05, -3.6, 0.3);
  put('pillarA', 8.15, -0.05, -3.6, 1.3);
  const seats = [put('pillarB', 3.35, -0.05, -8.1, 0.6), put('pillarC', -2.9, -0.05, -8.3, 2.2)];
  const fallen = put('pillarC', 1.2, 0.5, -8.5, 0, 0.82);
  fallen.rotation.set(0, 0.35, Math.PI / 2 - 0.05);
  birds(
    k,
    [...perches(seats, dice(11), 4), ...perches([fallen], dice(13), 4)],
    { back: '#ded6e6', belly: '#8d8296', glow: '#8a4a1c' },
    dice(17),
  );
  for (let i = 0; i < 34; i++) {
    const [a, b, c, d] = seeds[i],
      an = Math.PI * (1.06 + a * 0.88),
      r = 7.9 + b * 1.1,
      q = put(`rock${i % 3}`, Math.cos(an) * r, 0.02 + c * 0.06, Math.sin(an) * r, d * 6, 0.22 + c * c * 0.95);
    q.rotation.x = d * 3;
  }
  put('plinth', -5.9, -1, -7.3, 0.42, 0.95);
  put('plinth', 5.9, -1, -7.3, -0.42, 0.95);

  // ---- fragments of the other side drifting out of the rift ----
  const sm = new THREE.MeshStandardNodeMaterial({ color: '#5b4a66', roughness: 0.85, flatShading: true });
  sm.emissiveNode = vec3(0.1, 0.8, 0.68)
    .mul(smoothstep(0.05, 0.0, mx_noise_float(positionLocal.mul(4)).abs()))
    .mul(1.2);
  const shards = new THREE.InstancedMesh(lighter(parts.get('rock1')!.geometry, 2), sm, 60);
  shards.frustumCulled = false;
  g.add(shards);

  // ---- war cloth on the tall pillars ----
  for (const x of [-8.15, 8.15]) {
    const cm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.92 }),
      p: N = positionLocal,
      u: N = uv();
    // the cloth jerks when the ground does
    const tug: N = gale(k.blows, vec3(x, 0, -2.9), 2.2);
    cm.positionNode = p.add(
      vec3(
        sin(p.y.mul(2).add(t.mul(1.9))).mul(0.07),
        0,
        sin(p.y.mul(2.4).add(p.x.mul(3)).add(t.mul(2.7)))
          .mul(0.17)
          .add(length(tug).mul(0.5)),
      ).mul(float(1).sub(u.y)),
    );
    const weave: N = sin(u.x.mul(420))
        .mul(sin(u.y.mul(1100)))
        .mul(0.12)
        .add(0.9),
      stain: N = mx_fractal_noise_float(vec3(u.x.mul(4), u.y.mul(9), x), 4)
        .mul(0.5)
        .add(0.5),
      hem: N = step(0.44, u.x.sub(0.5).abs());
    const e: N = vec2(u.x.sub(0.5), u.y.sub(0.58).mul(2.8)),
      sign: N = smoothstep(0.035, 0.02, length(e).sub(0.27).abs()).max(smoothstep(0.03, 0.015, e.x.abs().add(e.y.abs()).sub(0.13).abs()));
    cm.colorNode = mix(color(x < 0 ? '#4a1f86' : '#8f1f14'), color('#c98a3a'), hem.max(sign).mul(0.9))
      .mul(weave)
      .mul(stain.mul(0.9).add(0.35))
      .mul(mix(1, 0.3, smoothstep(0.4, 0.02, u.y)));
    cm.maskNode = u.y.greaterThan(
      mx_noise_float(vec3(u.x.mul(9), x, 0))
        .mul(0.13)
        .add(0.12),
    );
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.1, 8, 20), cm);
    cl.position.set(x, 3.6, -2.92);
    cl.castShadow = true;
    g.add(cl);
  }
  k.live.push((time) => {
    seeds.forEach(([a, b, c, d, e], i) => {
      const u = (e + time * (0.008 + d * 0.012)) % 1,
        s = (0.12 + c * c * 1.1) * Math.sin(u * Math.PI);
      o.position.set(2 + (a - 0.3) * 15 * (0.3 + u), -2 + b * 5 + u * 12, -33 + c * 12);
      o.rotation.set(time * 0.2 * a + i, time * 0.17 * b + i * 2, 0);
      o.scale.set(s, s * (d > 0.6 ? 2 : 1), s);
      o.updateMatrix();
      shards.setMatrixAt(i, o.matrix);
    });
    shards.instanceMatrix.needsUpdate = true;
  });
  // ---- giant stone guardians: the last form of the first two beasts, carved by those who built the ring; see tools/carve.mjs ----
  const { scene: carved } = await load('arena/guardians.glb.gz'),
    stone = k.masonry('#90808c', 1.1, false, 1, MOSS, OCHRE),
    wing = k.masonry('#90808c', 1.1, false, 1, MOSS, OCHRE),
    gold = weldable(new THREE.MeshStandardNodeMaterial({ metalness: 1, side: THREE.DoubleSide }));
  wing.side = THREE.DoubleSide;
  // Old gilding: worn to bronze, green where the rain collects.
  {
    const n: N = mx_fractal_noise_float(positionWorld.mul(4), 4).mul(0.5).add(0.5),
      pat: N = smoothstep(0.46, 0.7, n);
    gold.colorNode = mix(vec3(0.72, 0.42, 0.15), vec3(0.12, 0.24, 0.19), pat.mul(0.8)).mul(n.mul(0.6).add(0.6));
    gold.roughnessNode = mix(0.34, 0.8, pat);
  }
  for (const [name, s, tall] of [
    ['zivra', -1, 1.62],
    ['kordrak', 1, 1.42],
  ] as const) {
    const o = new THREE.Group();
    o.position.set(s * 5.9, 0.94, -7.3);
    o.rotation.y = -Math.PI / 2 - s * 0.75;
    o.scale.setScalar(tall);
    g.add(o);
    for (const [part, m] of [
      ['body', stone],
      ['wing', wing],
      ['gold', gold],
    ] as const) {
      const q = carved.getObjectByName(`${name}-${part}`) as THREE.Mesh;
      q.material = m;
      q.castShadow = false;
      o.add(q);
    }
  }
  return back;
};

/** The old weather temple above the clouds, with the Rift in its sky. */
export const temple: Land = {
  air: {
    sun: ['#ffe4c8', 4.2],
    sky: ['#8a86c8', 0.32],
    ground: '#4a2a22',
    rift: ['#8aa0ff', 2.6],
    kick: ['#ffa055', 4.4],
    fog: '#3a2338',
    shine: 3.4,
    wet: 0.3,
    warm: '#ff5a28',
    glare: [5, 7, 0.8, '#ffb070'],
    mist: ['#c9809a', 0.5],
    tone: { dark: '#ece6ff', light: '#fff4e4', punch: 1.06, rich: 1.05 },
    cast: { kind: 'clouds', power: 0.75, size: 13, tint: '#ffd2a0', shade: '#8a5ad0' },
  },
  ground: { dust: '#8d7a80', crumbs: ['#6b5c68', '#443a48'] },
  wound: { dark: '#150d12', glow: '#ff7a34', shine: 0.7, cool: 1.4, heal: 14 },
  lamp: (i, power, time, _, jolt) => power + flame(i, time) * (1 + jolt * 2) + jolt * 14,
  struck: (fx, x, power) => {
    fx.powder(x, 0.1, 0, Math.round(power * 5), 0.8, '#a8949c');
    if (power < 0.75) return;
    // the bowls flare up, and old mortar trickles down the pillars
    for (const [fxx, y, z] of FIRES) {
      for (let n = 0; n < 3 + power * 3; n++) fx.brazier(fxx, y + n * 0.13, z);
      fx.gush(fxx, y + 0.2, z, Math.round(7 * power), 2.6 + power, ['#ff9a3a', '#ffd98a'], 0.5);
    }
    for (const [cx, cy, cz] of CORNICES)
      if (Math.random() < 0.3 + power * 0.45) {
        fx.crumble(cx, cy, cz, 5);
        fx.powder(cx, cy - 0.3, cz + 0.4, 4, 1, '#a8949c', true);
      }
  },
  weather: (fx, at) => {
    for (const [x, y, z] of FIRES) fx.brazier(x, y, z);
    fx.ember(at);
  },
  grow,
};
