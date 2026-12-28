import * as THREE from 'three/webgpu';
import {
  cameraPosition,
  exp,
  float,
  floor,
  fract,
  length,
  max,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  mx_worley_noise_vec2,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toView, dice, far, sheet, floorOf, lay, setter, lamp, type Kit, type Land, type N } from './kit';
import { shoal } from '../flock';
import { PEARL, TOLL, beads, rising, shafts, waves, weeds } from '../water';

const DAY: N = vec3(0.2, 0.86, 0.95);
const cast = (p: N): N => fract(sin(p.dot(vec2(127.1, 311.7))).mul(43758.5));

/** Daylight behind the ice: bright where the wind has cleared it, dim under snow, always slightly in motion. */
const daylight = (at: N, t: N): N => {
  const snow: N = mx_fractal_noise_float(vec3(at.x.mul(0.27), at.y.mul(0.36), 9), 3)
      .mul(0.5)
      .add(0.5),
    net = (s: number, v: number, z: number): N =>
      mx_noise_float(vec3(at.x.mul(s).add(t.mul(v)), at.y.mul(s * 1.25).sub(t.mul(v * 0.7)), t.mul(0.11).add(z))).abs();
  const web: N = smoothstep(0.17, 0, net(0.9, 0.07, 0).add(net(1.35, -0.06, 5)));
  return smoothstep(0.3, 0.66, snow).mul(0.8).add(0.16).add(web.mul(0.42));
};
/** Air that froze on its way up: stacks of pale discs at three depths of the ice. */
const pockets = (p: N, eye: N): N => {
  let sum: N = float(0);
  for (const [deep, size, k] of [
    [0.07, 1.9, 0.62],
    [0.24, 1.55, 0.36],
    [0.5, 1.2, 0.2],
  ]) {
    const q: N = p.xz.add(eye.xz.div(eye.y.abs().add(0.22)).mul(deep)).mul(size),
      c: N = floor(q),
      a: N = cast(c),
      b: N = cast(c.add(31.7)),
      off: N = q.sub(c).sub(0.5).sub(vec2(a, b).sub(0.5).mul(0.42)),
      r: N = b.mul(b).mul(0.25).add(0.05),
      d: N = length(off).add(mx_noise_float(vec3(q.x.mul(3), q.y.mul(3), 1)).mul(0.035)),
      crowd: N = smoothstep(-0.12, 0.2, mx_noise_float(vec3(c.x.mul(0.23), c.y.mul(0.23), 5))).mul(smoothstep(0.3, 0.42, a));
    sum = sum.add(
      smoothstep(r, r.sub(0.05), d)
        .mul(0.55)
        .add(smoothstep(0.045, 0, d.sub(r).abs()).mul(0.6))
        .mul(crowd)
        .mul(k),
    );
  }
  return sum;
};

/** The ice under the feet: daylight, frozen air, white fractures, and rings of every knock. `clean` = 0 where the carved circle lies. */
function glass(k: Kit, m: THREE.MeshStandardNodeMaterial, carve: N, relief: N, metal: N) {
  const p: N = positionWorld,
    eye: N = p.sub(cameraPosition).normalize(),
    crack = (a: N, s: number, w: number): N => {
      const v: N = mx_worley_noise_vec2(a.mul(s).add(vec2(mx_noise_float(vec3(a.x, a.y, 2)), mx_noise_float(vec3(a.x, a.y, 8))).mul(0.32)));
      return smoothstep(w, 0, v.y.sub(v.x));
    },
    under: N = p.xz.add(eye.xz.div(eye.y.abs().add(0.25)).mul(0.3)),
    day: N = daylight(under, k.t),
    split: N = crack(p.xz, 0.21, 0.02)
      .mul(smoothstep(-0.2, 0.3, mx_noise_float(vec3(p.x.mul(0.4), p.z.mul(0.4), 1))))
      .add(crack(under, 0.4, 0.1).mul(0.22)),
    air: N = pockets(p, eye),
    wave: N = waves(k, p),
    // the ice melts in cups, like sand on the bottom of a river
    cups: N = vec2(mx_noise_float(vec3(p.x.mul(1.1), p.z.mul(1.5), 3)), mx_noise_float(vec3(p.x.mul(1.1), p.z.mul(1.5), 13)));
  const foot = (x: N, y: N): N => smoothstep(1.15, 0.1, length(vec2(p.x.sub(x), p.z.mul(1.5)))).mul(smoothstep(1.4, 0, y)),
    hidden: N = max(foot(k.feet.x, k.feet.y), foot(k.feet.z, k.feet.w)); // a body on the ice keeps its own shade under it
  const light: N = day.mul(carve).mul(hidden.mul(-0.55).add(1));
  m.colorNode = mix(
    mix(vec3(0.035, 0.2, 0.32), vec3(0.1, 0.52, 0.62), day)
      .mul(carve)
      .add(vec3(0.5, 0.7, 0.75).mul(split.mul(0.5).add(air.mul(0.55)))),
    vec3(0.62, 0.5, 0.4),
    metal,
  );
  m.emissiveNode = DAY.mul(light.mul(light).mul(0.5).add(light.mul(0.11)))
    .add(vec3(0.62, 0.98, 1).mul(air.mul(light.mul(0.6).add(0.12))))
    .add(vec3(0.6, 0.95, 1).mul(split).mul(light).mul(0.5))
    .mul(metal.oneMinus())
    .add(PEARL.mul(wave).mul(air.mul(1.3).add(split.mul(0.8)).add(day.mul(0.3)).add(0.1)));
  m.roughnessNode = split.mul(0.35).add(air.mul(0.25)).add(0.1);
  m.metalnessNode = metal.mul(0.8);
  m.normalNode = toView(
    vec3(relief.x.add(cups.x.mul(0.1)).add(wave.mul(0.14)).negate(), 1, relief.y.add(cups.y.mul(0.1)).negate()).normalize(),
  );
  m.envMapIntensity = 1.2;
  return m;
}

/** A slab of broken ice: an uneven plate with bitten edges. */
function slab(rnd: () => number, w: number, h: number, thick: number) {
  const n = 7,
    s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5,
      r = 0.82 + rnd() * 0.24,
      x = Math.cos(a) * r * w * 0.5,
      y = (Math.sin(a) * r * 0.5 + 0.5) * h;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 1,
    steps: 1,
  });
  g.translate(0, 0, -thick / 2);
  return g;
}

const grow: Land['grow'] = async (k) => {
  const { g, t } = k,
    back = await k.paint('underice'),
    rnd = dice(97);
  {
    const m = sheet(),
      u: N = uv();
    const raw: N = far(back, u),
      sum: N = raw.dot(vec3(0.3, 0.55, 0.15));
    // the painting is hazy like real water; here its darks are deepened and its colours freed
    let c: N = mix(vec3(sum, sum, sum), raw, 1.22)
      .max(0)
      .pow(vec3(1.42, 1.36, 1.24))
      .mul(1.9);
    // The great bell knocks: rings run through the water, and the windows of the drowned town answer.
    const at: N = u.sub(vec2(0.5235, 0.432)).mul(vec2(2.5, 1)),
      r: N = length(at),
      toll: N = fract(t.div(TOLL)).mul(TOLL);
    let ring: N = float(0);
    for (const [late, k1] of [
      [0, 1],
      [0.55, 0.7],
      [1.1, 0.5],
    ]) {
      const go: N = toll.sub(late).max(0);
      ring = ring.add(
        smoothstep(0.014, 0, r.sub(go.mul(0.105)).abs())
          .mul(smoothstep(4, 0.3, go))
          .mul(smoothstep(0, 0.12, go))
          .mul(k1),
      );
    }
    const hum: N = exp(toll.mul(-1.1));
    c = c
      .add(
        PEARL.mul(ring)
          .mul(0.2)
          .mul(smoothstep(0.345, 0.4, u.y)),
      )
      .add(
        PEARL.mul(exp(r.mul(-11)))
          .mul(hum)
          .mul(0.5)
          .mul(smoothstep(0.34, 0.4, u.y)),
      )
      .add(
        c
          .mul(smoothstep(0.25, 0.7, c.r.sub(c.g.mul(0.75))))
          .mul(hum)
          .mul(0.9),
      );
    // the light in the water wanders as the clouds above the ice do
    c = c.mul(
      mx_noise_float(vec3(u.x.mul(5).add(u.y.mul(1.4)), u.y.mul(1.3), t.mul(0.09)))
        .mul(0.28)
        .add(1),
    );
    m.colorNode = c;
    k.horizon(m, g);
  }
  {
    const { p, c, r, hot, grey } = floorOf(k),
      gold: N = smoothstep(0.08, 0.22, c.r.sub(c.b.mul(1.6))).mul(hot.oneMinus()),
      m = glass(k, new THREE.MeshStandardNodeMaterial(), grey.mul(2.9).add(0.28).clamp(0, 1.25), r.xy.sub(0.5).mul(0.42), gold.mul(0.85));
    const beat: N = sin(t.mul(0.838).add(length(p.xz).mul(-0.9)))
      .mul(0.3)
      .add(0.7);
    m.emissiveNode = (m.emissiveNode as N).add(PEARL.mul(hot).mul(beat).mul(0.85));
    lay(k, m);
  }
  {
    // the ice goes on, heaving slowly, until the painted one takes over
    const p: N = positionWorld,
      geo = new THREE.RingGeometry(9.2, 46, 120, 26).rotateX(-Math.PI / 2),
      at = geo.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i),
        z = at.getZ(i),
        q = Math.hypot(x, z),
        a = Math.atan2(z, x),
        out = Math.min(1, Math.max(0, (q - 9.3) / 5));
      at.setY(
        i,
        -0.05 + out * (0.22 * Math.sin(a * 11 + q * 0.4) + 0.3 * Math.sin(q * 0.62 + a * 3) + 0.1 * Math.sin(a * 31)) - out * 0.12,
      );
    }
    geo.computeVertexNormals();
    const m = glass(k, new THREE.MeshStandardNodeMaterial(), float(1), vec2(0, 0), float(0));
    m.transparent = true;
    m.opacityNode = smoothstep(42, 20, length(p.xz));
    const l = new THREE.Mesh(geo, m);
    l.receiveShadow = true;
    g.add(l);
  }
  // ---- where the ice broke and froze again, its slabs hang into the water ----
  const ice = new THREE.MeshStandardNodeMaterial({ flatShading: true });
  {
    const p: N = positionWorld,
      n: N = mx_fractal_noise_float(p.mul(vec3(0.9, 1.6, 0.9)), 4)
        .mul(0.5)
        .add(0.5),
      eye: N = cameraPosition.sub(p).normalize(),
      rim: N = eye.dot(normalWorld).abs().clamp(0, 1).oneMinus(),
      flaw: N = smoothstep(0.03, 0, mx_noise_float(p.mul(vec3(1.5, 1.1, 1.5))).abs()),
      foam: N = smoothstep(0.1, 0.75, mx_fractal_noise_float(p.mul(vec3(1.3, 3.2, 1.3)), 4).add(0.12)),
      low: N = exp(p.y.max(0).mul(-0.85)); // daylight enters at the root and is spent on the way
    ice.colorNode = mix(vec3(0.012, 0.075, 0.17), vec3(0.13, 0.5, 0.62), n.mul(0.35).add(low.mul(0.6))).add(
      vec3(0.3, 0.42, 0.46).mul(foam).mul(0.3),
    );
    ice.emissiveNode = DAY.mul(low.mul(low).mul(0.8).add(low.mul(0.12)))
      .mul(n.mul(0.9).add(0.4))
      .add(vec3(0.3, 0.8, 0.95).mul(rim.pow(3)).mul(low.mul(0.6).add(0.2)))
      .add(
        vec3(0.4, 0.85, 0.95)
          .mul(flaw.mul(0.3).add(foam.mul(0.14)))
          .mul(low.add(0.12)),
      )
      .add(PEARL.mul(waves(k, p)).mul(0.16));
    ice.roughnessNode = foam.mul(0.4).add(0.09);
    ice.envMapIntensity = 1.3;
    const heap = (x: number, z: number, h: number, n1: number) => {
      const list: THREE.BufferGeometry[] = [];
      for (let i = 0; i < n1; i++) {
        const q = i / n1,
          H = h * (1 - q * 0.72) * (0.8 + rnd() * 0.35),
          lean = (rnd() - 0.5) * 0.9 + (i % 2 ? 0.28 : -0.22);
        list.push(
          slab(rnd, H * (0.5 + rnd() * 0.35), H, 0.16 + H * 0.07)
            .rotateZ(lean * (0.35 + q))
            .rotateX((rnd() - 0.5) * 0.7)
            .rotateY((rnd() - 0.5) * 1.9)
            .translate(x + (rnd() - 0.5) * h * 0.95 * (0.3 + q), -0.25 - H * 0.1, z + (rnd() - 0.5) * h * 0.5),
        );
      }
      const m = new THREE.Mesh(mergeGeometries(list), ice);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    heap(-7.7, -5.6, 3.6, 12);
    heap(8, -5.4, 4.1, 13);
    heap(-3.6, -10.6, 2.2, 9);
    heap(4.4, -11, 2.7, 10);
    heap(-12.2, -9.8, 5.2, 11);
    heap(12.8, -10.4, 4.6, 11);
    heap(-9.3, -1.9, 1.2, 8);
    heap(9.6, -1.7, 1.4, 8);
  }
  // The feet of the columns that carry the circle above: from here they stand on their heads.
  const put = setter(k, k.masonry('#5f7f90', 0.5, true, 0.9, vec3(0.05, 0.22, 0.24), { lichen: vec3(0.2, 0.5, 0.46) }));
  put('pillarC', -5.1, -0.1, -8, 0.5, 1);
  put('pillarB', 3.1, -0.1, -8.8, 2, 0.95);
  put('pillarA', 9.9, -0.2, -8, 1, 1);
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * (1.04 + rnd() * 0.92),
      r = 8.8 + rnd() * 1.8;
    put(`rock${i % 3}`, Math.cos(a) * r, 0.02, Math.sin(a) * r, rnd() * 6, 0.18 + rnd() ** 2 * 0.6);
  }
  weeds(k, rnd);
  shafts(k, rnd);
  beads(k, rnd);
  rising(k, rnd);
  let knocks = -1;
  k.live.push((time) => {
    const n = Math.floor(time / TOLL);
    if (n !== knocks && knocks >= 0) k.sign('toll', 0.8, 1);
    knocks = n;
  });
  shoal(k, 34, { back: '#0e4a66', side: '#9fe8f0', glow: '#ff9fd2' }, dice(53));
  lamp(k, '#ff9ad6', 13, -6.2, 1.3, -4.3);
  lamp(k, '#ffa8dc', 13, 6.5, 1.4, -4.1);
  return back;
};

/** The water under the Mere, where the floor is the sky of others. */
export const underice: Land = {
  air: {
    sun: ['#e6f6ff', 3.3],
    sky: ['#27408c', 0.72],
    ground: '#6fe6f8',
    rift: ['#ff9fdc', 4.2],
    kick: ['#7feaff', 3.8],
    fog: '#0a4a68',
    shine: 1.2,
    wet: 0.42,
    warm: '#ff9fd6',
    glare: [-9, 4, 0.13, '#a8fff8'],
    mist: ['#1f93b4', 0.42],
    tone: { dark: '#dfe6ff', light: '#fff8f4', punch: 1.1, rich: 1.04 },
    cast: { kind: 'net', power: 0.9, size: 3, tint: '#c8fff8', below: true, floor: 0.8 },
  },
  // the lamps are pearls: they flare with every knock of the bell
  lamp: (i, power, time, _, jolt) => power * (0.7 + 1.1 * Math.exp(-((time - 0.6 - i * 0.2 + TOLL) % TOLL) * 1.3) + jolt * 0.8),
  ground: { dust: '#8fd8e4', crumbs: ['#a8ecf4', '#4a9cb4'] },
  wound: { dark: '#d8fbff', glow: '#ff9fd2', shine: 0.9, cool: 1.6, heal: 8 },
  struck: (fx, x, power) => {
    fx.bubbles(x, 0.15, Math.round(power * 9), 0.7, 1.6);
    if (power < 0.75) return;
    fx.drops(x, Math.round(power * 12), 3.4 + power);
    for (const s of [-1, 1]) fx.bubbles(x + s * 2.6, 0.1, Math.round(power * 5), 1.1, 1.9);
  },
  weather: (fx, at) => {
    fx.mote(at, false);
  },
  grow,
};
