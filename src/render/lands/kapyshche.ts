import * as THREE from 'three/webgpu';
import {
  attribute,
  exp,
  float,
  length,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_float,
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
import { HALF, far, flame, lamp, sheet, toView, type Land, type N } from './kit';
import { turfOf } from '../strokes';
import { gale, ripple } from '../quake';
import { rime } from '../crust';
import { birds, perches } from '../flock';
import { idols, owl, tube, type Idol } from '../idols';

/**
 * Those who stand in the circle: place, height, the colour of the sign each keeps on the breast, and what he wears on the head.
 * One place among them is a flat stone with nothing on it.
 */
const IDOLS: readonly Idol[] = [
  [-8.6, -4.9, 2.7, '#8fe04a', 'beard'],
  [-5.5, -7.7, 3.0, '#ff7a8e', 'veil'],
  [-1.9, -9.1, 3.5, '#ffd95a', 'helm'],
  [5.5, -7.7, 3.05, '#ffb030', 'rays'],
  [8.6, -4.9, 2.75, '#ff7030', 'pot'],
];
/** The place nobody has stood on yet. */
const EMPTY: readonly [number, number] = [1.9, -9.1];
/** Where the moon hangs on the painted plane, as a share of its width and height. */
const MOON: readonly [number, number] = [0.637, 0.621];

const grow: Land['grow'] = async (k) => {
  const { g, t, rock, parts } = k,
    [ringC, ringR] = k.ring,
    blows = k.blows,
    back = await k.paint('kapyshche');
  /** Gusts roll over the grass as bands of light. */
  const gust = (p: N): N =>
    mx_noise_float(vec3(p.x.mul(0.3).sub(t.mul(0.32)), p.z.mul(0.5), t.mul(0.07)))
      .mul(0.5)
      .add(0.5);
  {
    const bm = sheet(),
      u: N = uv(),
      raw: N = far(back, u),
      lum: N = raw.dot(vec3(0.3, 0.55, 0.15));
    let c: N = raw.mul(2.6);
    // more stars than were painted: these ones blink, and only where the sky is dark
    const cell: N = mx_worley_noise_float(vec3(u.x.mul(260), u.y.mul(104), 3)),
      blink: N = mx_noise_float(vec3(u.x.mul(90), u.y.mul(40), t.mul(0.9)))
        .mul(0.5)
        .add(0.5),
      open: N = smoothstep(0.05, 0.02, lum).mul(smoothstep(0.5, 0.62, u.y));
    c = c.add(
      vec3(0.75, 0.86, 1.15)
        .mul(smoothstep(0.075, 0.02, cell))
        .mul(blink.pow(3))
        .mul(open)
        .mul(0.85),
    );
    // the moon breathes out, and the high clouds pass in front of it
    const away: N = length(vec2(u.x.sub(MOON[0]).mul(2.5), u.y.sub(MOON[1])));
    c = c.add(
      vec3(0.42, 0.58, 1)
        .mul(exp(away.mul(-7)))
        .mul(sin(t.mul(0.35)).mul(0.04).add(0.085)),
    );
    const drift: N = mx_fractal_noise_float(vec3(u.x.mul(5).sub(t.mul(0.012)), u.y.mul(16), t.mul(0.02)), 4)
      .mul(0.5)
      .add(0.5);
    c = mix(
      c,
      vec3(0.2, 0.3, 0.5).mul(exp(away.mul(-3)).mul(1.6).add(0.25)),
      smoothstep(0.52, 0.8, drift)
        .mul(smoothstep(0.52, 0.62, u.y))
        .mul(smoothstep(0.98, 0.8, u.y))
        .mul(0.3),
    );
    // its road on the lake is made of single sparks
    const glit: N = mx_noise_float(vec3(u.x.mul(1100), u.y.mul(3400), t.mul(1.5)));
    c = c.add(
      vec3(0.8, 0.95, 1.25)
        .mul(smoothstep(0.5, 0.82, glit))
        .mul(smoothstep(0.31, 0.328, u.y))
        .mul(smoothstep(0.357, 0.352, u.y))
        .mul(exp(u.x.sub(MOON[0]).abs().mul(-24)))
        .mul(0.9),
    );
    // mist walks along the foot of the ridges
    const fog: N = mx_fractal_noise_float(vec3(u.x.mul(7).add(t.mul(0.01)), u.y.mul(30), t.mul(0.015)), 3)
      .mul(0.5)
      .add(0.5);
    c = mix(c, vec3(0.085, 0.2, 0.34), fog.mul(exp(u.y.sub(0.385).abs().mul(-22))).mul(0.5));
    bm.colorNode = c;
    k.horizon(bm, g);
  }
  // ---- the old circle: the same stone as everywhere, with hoarfrost in every seam ----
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
      grey: N = c.dot(vec3(0.3, 0.5, 0.2));
    const soil: N = smoothstep(0.5, 0.72, n.add(smoothstep(4.5, 9, far).mul(0.38))).mul(hot.oneMinus()),
      needles = rime(p.xz, 2.2, smoothstep(0.3, 0.74, n.add(k.z.mul(0.16)))),
      moss: N = needles.ice.mul(0.7).add(needles.spine.mul(needles.ice).mul(0.3));
    fm.normalNode = toView(vec3(s.x.negate(), 1, s.y.negate()).normalize());
    const stone: N = mix(vec3(0.62, 0.66, 0.74).mul(grey.mul(2.9).add(0.12)), vec3(0.62, 0.72, 0.9), moss.mul(0.72)),
      earth: N = mix(vec3(0.05, 0.07, 0.075), vec3(0.11, 0.16, 0.15), k2.z);
    fm.colorNode = mix(stone.mul(k.z.mul(0.7).add(0.62)), earth.mul(k.z.mul(0.8).add(0.5)), soil);
    fm.roughnessNode = mix(r.z.mul(0.5).add(0.38), float(0.95), soil.max(moss));
    const pulse: N = sin(length(p.xz).mul(1.6).sub(t.mul(0.7)))
      .mul(0.5)
      .add(0.5);
    // the signs in the floor breathe, slowly, as sleepers do
    fm.emissiveNode = vec3(0.5, 0.46, 1)
      .mul(hot)
      .mul(pulse.pow(2).mul(0.5).add(0.16))
      .mul(sin(t.mul(0.9)).mul(0.3).add(0.8))
      .add(vec3(0.7, 0.8, 1).mul(hot).mul(ripple(blows, p)).mul(1.2));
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
  gm.colorNode = mix(vec3(0.02, 0.05, 0.05), vec3(0.09, 0.19, 0.2), gust(gp)).mul(turfOf(gp.xz));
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
  for (let i = 0; i < 10500; i++) {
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
      mix(vec3(0.008, 0.03, 0.032), vec3(0.016, 0.026, 0.045), dry),
      mix(vec3(0.13, 0.34, 0.33), vec3(0.42, 0.5, 0.74), dry),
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
  const wall = k.masonry('#8f97ad', 0.5, true, 0.7, vec3(0.74, 0.8, 0.95), { frost: true }),
    set = (n: string, x: number, y: number, z: number, turn = 0, s = 1) => {
      const q = new THREE.Mesh(parts.get(n)!.geometry, wall);
      q.position.set(x, y, z);
      q.rotation.y = turn;
      q.scale.setScalar(s);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    };
  const seats = [set('pillarB', -11.6, -0.3, -8.4, 0.4, 1.1), set('pillarC', 11.9, -0.3, -8.8, 1.4, 1.15)];
  const down = set('pillarC', -6.3, 0.3, -11.6, 0, 0.8);
  down.rotation.set(0, -0.4, Math.PI / 2 - 0.04);
  birds(k, [...perches(seats, rnd, 3), ...perches([down], rnd, 4)], { back: '#6a7088', belly: '#f2f4ff' }, rnd);
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * (1.05 + rnd() * 0.9),
      r = 9.6 + rnd() * 2.4,
      q = set(`rock${i % 3}`, Math.cos(a) * r, 0.02, Math.sin(a) * r, rnd() * 6, 0.25 + rnd() ** 2 * 1.1);
    q.rotation.x = rnd() * 3;
  }
  // ---- the idols: old wood gone grey, hoarfrost on every ledge, and under the breast of each a sign that still breathes ----
  const { wood, signs } = idols(k, IDOLS);
  // ---- the flat stone, a wreath somebody keeps bringing, and a light in front of everyone ----
  const stone = new THREE.Mesh(
    tube(0.72, 0.84, 0.34, -0.06, 18),
    k.masonry('#8f97ad', 1.1, false, 0.7, vec3(0.74, 0.8, 0.95), { frost: true }),
  );
  stone.position.set(EMPTY[0], 0, EMPTY[1]);
  stone.castShadow = stone.receiveShadow = true;
  g.add(stone);
  const straw = new THREE.MeshStandardNodeMaterial({ roughness: 1 });
  straw.colorNode = mix(vec3(0.2, 0.17, 0.13), vec3(0.5, 0.44, 0.34), mx_noise_float(positionWorld.mul(40)).mul(0.5).add(0.5));
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 22).rotateX(Math.PI / 2), straw);
  wreath.position.set(EMPTY[0], 0.31, EMPTY[1] + 0.05);
  g.add(wreath);
  owl(k, wood, EMPTY);
  const clay = new THREE.MeshStandardNodeMaterial({ roughness: 0.8 });
  clay.colorNode = vec3(0.2, 0.09, 0.06);
  const fire = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  {
    const p: N = positionLocal,
      up: N = p.y.div(0.16).clamp(0, 1),
      lick: N = sin(t.mul(17).add(positionWorld.x.mul(9))).mul(sin(t.mul(9.3).add(positionWorld.z.mul(5))));
    fire.positionNode = p.add(vec3(lick.mul(0.018).mul(up), lick.mul(0.012).mul(up), 0));
    fire.colorNode = mix(vec3(1.4, 0.5, 0.1), vec3(1.5, 1.2, 0.6), up.oneMinus()).mul(lick.mul(0.12).add(1.2));
    fire.opacityNode = up.oneMinus().mul(0.5).add(0.5);
  }
  const bowls: THREE.BufferGeometry[] = [],
    flames: THREE.BufferGeometry[] = [];
  for (const [x, z] of [...IDOLS.map(([x, z]) => [x * 0.9, z * 0.9 + 0.55] as const), [EMPTY[0], EMPTY[1] + 0.95] as const]) {
    bowls.push(tube(0.1, 0.06, 0.07, 0, 9).translate(x, 0, z));
    flames.push(new THREE.ConeGeometry(0.035, 0.16, 7).translate(x, 0.15, z));
  }
  g.add(new THREE.Mesh(mergeGeometries(bowls), clay), new THREE.Mesh(mergeGeometries(flames), fire));
  lamp(k, '#ffa24a', 8, -6.2, 0.55, -5.4, 9);
  lamp(k, '#ffa24a', 8, 6.2, 0.55, -5.4, 9);
  // ---- poppies gone to seed among the grass, and a few that still have their red ----
  {
    const n = 260,
      heads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), undefined, n),
      pm = new THREE.MeshStandardNodeMaterial({ roughness: 0.7 }),
      tint = new Float32Array(n * 3);
    heads.material = pm;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.03 + rnd() * 0.94),
        r = 9.5 + rnd() ** 1.4 * 7,
        x = Math.cos(a) * r * 1.12,
        z = Math.sin(a) * r,
        red = rnd() < 0.45,
        s = red ? 0.07 + rnd() * 0.04 : 0.035 + rnd() * 0.02;
      o.position.set(x, height(x, z) + 0.45 + rnd() * 0.3, z);
      o.rotation.set(rnd() - 0.5, rnd() * 6, rnd() - 0.5);
      o.scale.set(s, s * (red ? 0.5 : 1.25), s);
      o.updateMatrix();
      heads.setMatrixAt(i, o.matrix);
      tint.set(red ? [0.55, 0.03, 0.05] : [0.2, 0.17, 0.16], i * 3);
    }
    heads.geometry.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
    const c: N = attribute('tint', 'vec3');
    pm.colorNode = c;
    pm.emissiveNode = c.mul(smoothstep(0.3, 0.5, c.x)).mul(0.55);
    heads.frustumCulled = false;
    g.add(heads);
    k.lush.push((share) => {
      heads.count = Math.round(n * share);
    });
  }
  // ---- what the lullaby is made of: slow dust in the moonlight ----
  {
    const n = 260,
      f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), undefined, n),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
      at = new Float32Array(n * 4),
      I = new THREE.Matrix4();
    f.material = m;
    for (let i = 0; i < n; i++) {
      at.set([(rnd() - 0.5) * 26, rnd() * 8, -10 + rnd() * 14, rnd()], i * 4);
      f.setMatrixAt(i, I);
    }
    f.geometry.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    const a: N = attribute('at', 'vec4'),
      q: N = attribute('position', 'vec3'),
      s: N = a.w.mul(a.w).mul(0.05).add(0.018),
      y: N = a.y.sub(t.mul(a.w.mul(0.12).add(0.1))).mod(8),
      x: N = a.x
        .add(t.mul(a.w.mul(0.1).add(0.08)))
        .add(sin(t.mul(0.5).add(a.w.mul(40))).mul(0.5))
        .add(13)
        .mod(26)
        .sub(13);
    const gust2: N = gale(k.blows, vec3(x, 0, a.z))
      .mul(smoothstep(3, 0, y))
      .mul(0.8);
    m.positionNode = vec3(
      x.add(q.x.mul(s)).add(gust2.x),
      y.add(q.y.mul(s)).add(length(gust2).mul(0.5)),
      a.z.add(sin(t.mul(0.4).add(a.w.mul(20))).mul(0.4)),
    );
    m.colorNode = mix(vec3(0.55, 0.7, 1.2), vec3(1, 0.85, 0.6), smoothstep(0.86, 0.9, a.w));
    m.opacityNode = smoothstep(0.5, 0.05, length(uv().sub(0.5)))
      .mul(smoothstep(0, 0.8, y))
      .mul(
        sin(t.mul(a.w.mul(2).add(0.7)).add(a.w.mul(90)))
          .mul(0.35)
          .add(0.55),
      )
      .mul(0.55);
    f.frustumCulled = false;
    g.add(f);
  }
  k.live.push((time) => {
    signs.forEach((s, i) => s.scale.setScalar(1 + 0.12 * Math.sin(time * 0.8 + i * 1.3)));
  });
  return back;
};

/** The hill behind the old temple, where the first keepers of Kodria went to sleep as wood, an hour before a dawn that has taken its time. */
export const kapyshche: Land = {
  air: {
    sun: ['#b6c8ff', 3.5],
    sky: ['#4a66c0', 0.6],
    ground: '#1a3a40',
    rift: ['#a8b4ff', 3.4],
    kick: ['#ffa860', 3],
    fog: '#1c3050',
    shine: 2.2,
    wet: 0.14,
    warm: '#ffa24a',
    glare: [15, 13.3, 0.5, '#bcd2ff'],
    mist: ['#7fa6d8', 0.62],
    tone: { dark: '#dfe4ff', light: '#f6f4ff', punch: 1.08, rich: 1.1 },
    cast: { kind: 'clouds', power: 0.4, size: 13, tint: '#cfe0ff', shade: '#4a5ad0' },
  },
  ground: { dust: '#9aa6c4', crumbs: ['#6c7690', '#454c66'] },
  wound: { dark: '#0a0c18', glow: '#b9a8ff', shine: 0.8, cool: 1.6, heal: 14 },
  lamp: (i, power, time, _, jolt) => power + flame(i, time) * 0.45 * (1 + jolt * 2) + jolt * 8,
  struck: (fx, x, power) => {
    fx.blades(x, Math.round(power * 13), 0.7 + power * 0.35, 0, TINTS);
    if (power < 0.75) return;
    for (const s of [-1, 1]) fx.blades(x + s * 3.4, Math.round(power * 6), 0.6, -2.4, TINTS);
    // the frost comes off the nearest of the sleepers
    const [ix, iz, ih] = IDOLS.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
    fx.powder(ix, ih * 0.9, iz, 8, 1, '#eef2ff', true);
  },
  weather: (fx, at) => {
    fx.firefly(at);
    if (Math.random() < 0.35) fx.mote(at, false);
  },
  grow,
};
const TINTS = ['#2f5c5e', '#7f8fc0', '#1f4044', '#dfe6ff'];
